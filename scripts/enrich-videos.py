#!/usr/bin/env python3
"""Give freshly found videos everything the app shows, without anyone editing JSON by hand.

Runs after scripts/update-videos.py (and scripts/import-timeline.py) in the "Update videos" workflow.
For every video that has no real summary yet (no summary, or an auto-written one):
  * who      characters whose name appears in the title / description  -> summary.characterIds
  * arc      (only for videos added automatically, with no arc) the story arc that covers the upload date,
             preferring the arc the same creator was just uploading in  -> video.arcIds, video.arcAuto = true
  * dates    every arc's startDate/endDate is widened to cover all of its videos -> arcs.json
  * summary  a short, honest auto-written text, flagged "auto": true (the app says so). When the community
             timeline later gets a real summary, import-timeline.py replaces it.
Thumbnails need nothing: the app builds them from the YouTube id. Hand-written data is never overwritten.
"""
import json, re, sys
from datetime import date, timedelta
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "src" / "data"
STOP = {"null", "king", "queen", "boss", "real", "mafia", "empire", "ghost", "prince", "dream"}
MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]


def load(n):
    return json.loads((DATA / f"{n}.json").read_text(encoding="utf-8"))


def save(n, v):
    (DATA / f"{n}.json").write_text(json.dumps(v, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def d(s):
    try:
        return date.fromisoformat(s)
    except Exception:  # noqa: BLE001
        return None


def pick_arc(video, videos, arcs):
    up = d(video["uploadDate"])
    if not up:
        return None
    mine = sorted([v for v in videos if v["creatorId"] == video["creatorId"] and v["id"] != video["id"] and v.get("arcIds")
                   and d(v["uploadDate"]) and d(v["uploadDate"]) <= up], key=lambda v: v["uploadDate"], reverse=True)
    recent = [a for v in mine[:6] for a in v["arcIds"]]
    best, best_score = None, -1
    for a in arcs:
        s, e = d(a.get("startDate") or ""), d(a.get("endDate") or "")
        if not s or not e:
            continue
        if s - timedelta(days=7) <= up <= e + timedelta(days=21):
            score = recent.count(a["id"]) * 10 + (e.toordinal() / 1e6)
            if score > best_score:
                best, best_score = a["id"], score
    if best:
        return best
    if mine and (up - d(mine[0]["uploadDate"])).days <= 45:
        return mine[0]["arcIds"][0]
    return None


def main():
    videos, summaries, characters, arcs, creators = (load(n) for n in ("videos", "summaries", "characters", "arcs", "creators"))
    sums = {s["videoId"]: s for s in summaries}
    arc_by_id = {a["id"]: a for a in arcs}
    cname = {c["id"]: c["name"] for c in creators}
    matchers = []
    for c in characters:
        n = (c.get("name") or "").strip()
        if len(n) >= 4 and n.lower() not in STOP:
            matchers.append((c["id"], re.compile(r"(?<![\w])" + re.escape(n) + r"(?![\w])", re.I)))

    touched = 0
    for v in videos:
        s = sums.get(v["id"])
        if s and not s.get("auto"):
            continue           # a real summary exists: leave it alone
        if not v.get("arcIds") and v.get("autoAdded"):
            arc = pick_arc(v, videos, arcs)
            if arc:
                v["arcIds"], v["arcAuto"] = [arc], True
        text = f"{v.get('title', '')}\n{v.get('description', '')}"
        who = sorted({cid for cid, rx in matchers if rx.search(text)})
        if s is None:
            s = {"id": f"sum-{v['id']}", "videoId": v["id"], "summary": "", "importantEvents": [], "characterIds": [], "locationIds": [], "auto": True}
            summaries.append(s)
            sums[v["id"]] = s
        s["characterIds"] = sorted(set(s.get("characterIds") or []) | set(who))
        up = d(v["uploadDate"])
        who_name = cname.get(v["creatorId"], v["creatorId"])
        when_en = f"{up.day} {MONTHS_EN[up.month - 1]} {up.year}" if up else ""
        when_ar = f"{up.day} {MONTHS_AR[up.month - 1]} {up.year}" if up else ""
        arc = arc_by_id.get((v.get("arcIds") or [None])[0])
        en = f"{who_name}'s video “{v['title']}”, uploaded on {when_en}."
        ar = f"فيديو «{v['title']}» من منظور {who_name}، رُفع بتاريخ {when_ar}."
        if arc:
            en += f" It is part of the {arc['title']}."
            ar += f" وهو جزء من {arc['title']}."
        s["summary"], s["summaryAr"], s["auto"] = en, ar, True
        if not v.get("summaryId"):
            v["summaryId"] = s["id"]
        touched += 1

    # Keep every arc's date range covering all of its videos (the app also does this when it loads).
    for a in arcs:
        ups = [v["uploadDate"] for v in videos if a["id"] in (v.get("arcIds") or []) and d(v["uploadDate"])]
        if ups:
            a["startDate"] = min([a["startDate"], *ups]) if a.get("startDate") else min(ups)
            a["endDate"] = max([a["endDate"], *ups]) if a.get("endDate") else max(ups)

    save("videos", videos)
    save("summaries", summaries)
    save("arcs", arcs)
    print(f"Enriched {touched} videos.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
