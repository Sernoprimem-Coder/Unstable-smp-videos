#!/usr/bin/env python3
"""Find new Unstable SMP videos on the four creators' channels and add them to src/data/videos.json.

Uses yt-dlp (no API key needed). Channel handles come from creators.json ("handle").
Only the Videos and Streams tabs are scanned, so Shorts are excluded. A video counts as an
Unstable SMP video when its title or description mentions Unstable SMP / Server / Universe.
Existing records (arcs, summaries, tags) are never overwritten; new ones start with no arc.
"""
import json, os, re, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "src" / "data"
STORY = re.compile(r"\bunstable\s*(?:smp|server|universe)\b", re.I)


def load(name):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def save(name, value):
    (DATA / f"{name}.json").write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def ytdlp(args, timeout):
    return subprocess.check_output([sys.executable, "-m", "yt_dlp", "--no-warnings", "--ignore-errors", *args],
                                   text=True, stderr=subprocess.PIPE, timeout=timeout)


# QUICK=1 (set by the 30-minute schedule) only looks at each tab's newest uploads, so a run takes seconds.
# Manual runs scan deeper to catch anything older that was missed.
DEPTH = "12" if os.environ.get("QUICK") else "100"


def scan(handle):
    found, errors = {}, {}
    for tab in ("videos", "streams"):
        try:
            data = json.loads(ytdlp(["--dump-single-json", "--flat-playlist", "--playlist-end", DEPTH,
                                     f"https://www.youtube.com/{handle}/{tab}"], 240))
            for e in data.get("entries") or []:
                vid = (e or {}).get("id")
                if vid and len(vid) == 11:
                    found[vid] = e
        except Exception as err:  # noqa: BLE001
            errors[tab] = str(err).replace("\n", " ")[:200]
    return found, errors


def details(ids):
    out = {}
    for i in range(0, len(ids), 20):
        urls = [f"https://www.youtube.com/watch?v={v}" for v in ids[i:i + 20]]
        try:
            raw = ytdlp(["--dump-json", "--skip-download", "--no-playlist", *urls], 300)
        except Exception:  # noqa: BLE001
            continue
        for line in raw.splitlines():
            try:
                m = json.loads(line)
                out[m["id"]] = m
            except Exception:  # noqa: BLE001
                pass
    return out


def fmt(sec):
    h, r = divmod(int(sec), 3600)
    m, s = divmod(r, 60)
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m}:{s:02d}"


def iso_date(m):
    d = m.get("upload_date") or ""
    return f"{d[:4]}-{d[4:6]}-{d[6:8]}" if len(d) == 8 and d.isdigit() else ""


def main():
    videos, creators = load("videos"), load("creators")
    known = {v["id"] for v in videos}
    added, problems = [], []

    for c in creators:
        handle = c.get("handle")
        if not handle:
            print(f"Skipping {c['id']}: no handle")
            continue
        found, errors = scan(handle)
        if errors:
            problems.append(f"{c['id']}: {errors}")
        new_ids = [v for v in found if v not in known]
        meta = details(new_ids)
        for vid in new_ids:
            m = meta.get(vid)
            if not m:
                continue
            if not STORY.search(f"{m.get('title', '')} {m.get('description', '')}"):
                continue
            date = iso_date(m)
            if not date:
                continue
            videos.append({"id": vid, "legacyId": "", "title": m["title"].strip(), "creatorId": c["id"], "uploadDate": date,
                           "duration": fmt(m["duration"]) if m.get("duration") else "", "thumbnail": "", "arcIds": [],
                           "tags": [], "summaryId": None, "description": (m.get("description") or "")[:400],
                           "sourceUrl": f"https://www.youtube.com/watch?v={vid}", "verified": True, "autoAdded": True})
            known.add(vid)
            added.append(vid)
        print(f"{c['id']}: scanned {len(found)}, new story videos so far {len(added)}")

    if added:
        # remembered for scripts/send-push.py (not committed: .gitignore)
        creator_name = {c["id"]: c.get("name", c["id"]) for c in creators}
        by_id = {v["id"]: v for v in videos}
        (DATA.parent.parent / ".added-videos.json").write_text(json.dumps(
            [{"id": i, "title": by_id[i]["title"], "creator": creator_name.get(by_id[i]["creatorId"], by_id[i]["creatorId"]),
              "uploadDate": by_id[i]["uploadDate"]} for i in added], ensure_ascii=False), encoding="utf-8")
        videos.sort(key=lambda v: (v["uploadDate"], v["id"]), reverse=True)
        save("videos", videos)
        updates = load("updates")
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        updates.append({"id": f"videos-{today}-{len(updates)}", "date": today, "type": "new-videos",
                        "title": f"{len(added)} new videos", "description": "Found on the creators' channels. Arc, characters and summary are filled in automatically.",
                        "videoIds": added[:20]})
        save("updates", updates)
    for p in problems:
        print("warning:", p)
    print(f"Added {len(added)} videos.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
