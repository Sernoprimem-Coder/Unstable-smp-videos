#!/usr/bin/env python3
"""Fill the archive from the community project unstable-atlas/timeline.

What it fills (and only fills: anything you wrote by hand is kept):
  * summaries.json   real episode summaries (replaces the auto-written placeholders), plus "who" (characterIds)
  * videos.json      empty durations, story-order fields (storyDate, season)
  * characters.json  the character list with descriptions and a face icon index
  * public/faces/characters.webp  the face sprite sheet used for those icons

Text comes from the Unstable Universe Wiki (CC BY-SA 3.0) via that project, so every imported
summary/character is tagged  "source": "unstable-universe-wiki"  and the app shows the credit.

Usage:
  python3 scripts/import-timeline.py                 # downloads the latest data from GitHub
  python3 scripts/import-timeline.py --from DIR      # use a local checkout (DIR/data, DIR/faces)
Safe to run again and again (idempotent). Network errors never damage existing data.
"""
import argparse, json, re, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "data"
FACES = ROOT / "public" / "faces"
BASE = "https://raw.githubusercontent.com/unstable-atlas/timeline/main/"
SOURCE = "unstable-universe-wiki"


def read(name):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def write(name, value):
    (DATA / f"{name}.json").write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def fetch(path, local):
    if local:
        return (Path(local) / path).read_bytes()
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "unstable-archive-importer"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def norm(s):
    return re.sub(r"[^a-z0-9]+", "", (s or "").lower())


def slug(s):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", (s or "").lower())).strip("-")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="local", default=None)
    args = ap.parse_args()
    try:
        poster = json.loads(fetch("data/poster.json", args.local))
        chars_meta = json.loads(fetch("data/characters.json", args.local))
    except Exception as err:  # noqa: BLE001
        print(f"Could not download timeline data ({err}). Nothing changed.")
        return 0

    videos, summaries, characters, arcs = read("videos"), read("summaries"), read("characters"), read("arcs")
    by_legacy = {v.get("legacyId"): v for v in videos if v.get("legacyId")}
    by_id = {v["id"]: v for v in videos}
    sum_by_video = {s["videoId"]: s for s in summaries}
    arc_by_name = {norm(a["title"]): a["id"] for a in arcs}
    t_arc_to_app = {tid: arc_by_name.get(norm(a.get("name"))) for tid, a in (poster.get("arcs") or {}).items()}

    ep_to_video = {}
    for ep in poster["episodes"]:
        v = by_legacy.get(ep["id"]) or by_id.get(ep.get("youtube"))
        if v:
            ep_to_video[ep["id"]] = (ep, v)

    # ---- characters -------------------------------------------------------------------------
    meta = chars_meta.get("chars", {})
    existing = {c["id"]: c for c in characters}
    ep_chars = {}      # episode id -> [app character ids]
    char_arcs = {}     # app character id -> set(app arc ids)
    new_chars = updated_chars = 0
    for c in poster.get("characters", []):
        cid = slug(c["id"][5:] if c["id"].startswith("char-") else c["id"])
        if not cid:
            continue
        m = meta.get(c["id"], {})
        rec = existing.get(cid)
        if rec is None:
            rec = {"id": cid, "name": c["name"], "description": "", "affiliations": [], "image": "", "imageSource": "",
                   "arcIds": [], "relationships": [], "verified": True}
            characters.append(rec)
            existing[cid] = rec
            new_chars += 1
        else:
            updated_chars += 1
        if not (rec.get("description") or "").strip() and m.get("d"):
            rec["description"] = m["d"]
            rec["source"] = SOURCE
        if "f" in m:
            rec["face"] = m["f"]
        for eid in c.get("eps", []):
            ep_chars.setdefault(eid, []).append(cid)
            if eid in ep_to_video:
                for tarc in [ep_to_video[eid][0].get("arc")]:
                    app_arc = t_arc_to_app.get(tarc)
                    if app_arc:
                        char_arcs.setdefault(cid, set()).add(app_arc)
    for cid, a in char_arcs.items():
        rec = existing[cid]
        rec["arcIds"] = sorted(set(rec.get("arcIds") or []) | a)
    characters.sort(key=lambda c: c["name"].lower())

    # ---- summaries, durations, story order -------------------------------------------------
    replaced = filled_dur = who_added = created = 0
    for eid, (ep, v) in ep_to_video.items():
        s = sum_by_video.get(v["id"])
        if s is None:
            s = {"id": f"sum-{v['id']}", "videoId": v["id"], "summary": "", "importantEvents": [], "characterIds": [], "locationIds": []}
            summaries.append(s)
            sum_by_video[v["id"]] = s
            created += 1
        if (s.get("auto") or not (s.get("summary") or "").strip()) and ep.get("summary"):
            s["summary"] = ep["summary"]
            s.pop("summaryAr", None)   # the old Arabic text was the generic placeholder
            s.pop("auto", None)
            s["source"] = SOURCE
            replaced += 1
        ids = ep_chars.get(eid, [])
        merged = sorted(set(s.get("characterIds") or []) | set(ids))
        if merged != (s.get("characterIds") or []):
            who_added += 1
            s["characterIds"] = merged
        if not v.get("summaryId"):
            v["summaryId"] = s["id"]
        if not v.get("duration") and ep.get("dur"):
            v["duration"] = ep["dur"]
            filled_dur += 1
        if ep.get("season"):
            v["season"] = ep["season"]
        if ep.get("date") and re.fullmatch(r"\d\d/\d\d/\d{4}", ep["date"]):
            d, m_, y = ep["date"].split("/")
            v["storyDate"] = f"{y}-{m_}-{d}"

    write("characters", characters)
    write("summaries", summaries)
    write("videos", videos)

    # face sprite sheet (optional: the app falls back to a letter avatar when it is missing)
    try:
        FACES.mkdir(parents=True, exist_ok=True)
        (FACES / "characters.webp").write_bytes(fetch("faces/characters.webp", args.local))
        grid = {"cols": chars_meta.get("cols", 16), "cell": chars_meta.get("cell", 10), "rows": chars_meta.get("rows", 13)}
        (FACES / "characters.json").write_text(json.dumps(grid) + "\n", encoding="utf-8")
    except Exception as err:  # noqa: BLE001
        print(f"warning: could not fetch face sprites ({err})")

    print(f"Episodes matched: {len(ep_to_video)}/{len(poster['episodes'])}")
    print(f"Summaries replaced: {replaced}, created: {created}, 'who' updated on {who_added} videos")
    print(f"Durations filled: {filled_dur}")
    print(f"Characters: {new_chars} new, {updated_chars} existing, {len(characters)} total")
    return 0


if __name__ == "__main__":
    sys.exit(main())
