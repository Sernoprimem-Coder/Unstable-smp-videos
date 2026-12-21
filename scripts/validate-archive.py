#!/usr/bin/env python3
"""Validate src/data/*.json: required fields, duplicate ids, and cross-references. Exit 1 on errors."""
import json, re, sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "src" / "data"
NAMES = ["videos", "creators", "arcs", "characters", "events", "locations", "maps", "wiki", "summaries", "updates"]
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
errors, warnings = [], []

data = {}
for n in NAMES:
    try:
        data[n] = json.loads((DATA / f"{n}.json").read_text(encoding="utf-8"))
        if not isinstance(data[n], list):
            errors.append(f"{n}.json must be a JSON array")
    except Exception as e:  # noqa: BLE001
        errors.append(f"{n}.json: {e}")
if errors:
    print("\n".join(errors)); sys.exit(1)

ids = {n: set() for n in NAMES}
for n in NAMES:
    for i, rec in enumerate(data[n]):
        rid = rec.get("id")
        if not rid:
            errors.append(f"{n}[{i}]: missing id")
        elif rid in ids[n]:
            errors.append(f"{n}: duplicate id {rid}")
        else:
            ids[n].add(rid)

for v in data["videos"]:
    t = f"videos/{v.get('id')}"
    for f in ("title", "creatorId", "uploadDate"):
        if not v.get(f):
            errors.append(f"{t}: missing {f}")
    if v.get("creatorId") and v["creatorId"] not in ids["creators"]:
        errors.append(f"{t}: unknown creatorId {v['creatorId']}")
    if v.get("uploadDate") and not DATE.match(v["uploadDate"]):
        errors.append(f"{t}: uploadDate must be YYYY-MM-DD")
    if v.get("id") and not re.fullmatch(r"[\w-]{11}", v["id"]):
        warnings.append(f"{t}: id does not look like a YouTube video id")
    for a in v.get("arcIds", []):
        if a not in ids["arcs"]:
            errors.append(f"{t}: unknown arcId {a}")
    if v.get("summaryId") and v["summaryId"] not in ids["summaries"]:
        errors.append(f"{t}: unknown summaryId {v['summaryId']}")

refs = [("summaries", "videoId", "videos"), ("events", "creatorIds", "creators"), ("events", "characterIds", "characters"),
        ("events", "arcIds", "arcs"), ("events", "videoIds", "videos"), ("arcs", "characterIds", "characters"),
        ("arcs", "eventIds", "events"), ("locations", "mapId", "maps"), ("wiki", "videoIds", "videos"),
        ("wiki", "characterIds", "characters"), ("wiki", "arcIds", "arcs"), ("summaries", "characterIds", "characters"),
        ("summaries", "locationIds", "locations"), ("characters", "arcIds", "arcs")]
for src, field, target in refs:
    for rec in data[src]:
        vals = rec.get(field) or []
        for val in ([vals] if isinstance(vals, str) else vals):
            if val not in ids[target]:
                errors.append(f"{src}/{rec.get('id')}: {field} references unknown {target} id {val}")


# Two different videos must never share (nearly) the same summary: a new video with a title like an old one once got the old one's text.
import difflib, itertools, re as _re
_sums = [(x.get("videoId"), _re.sub(r"\s+", " ", str(x.get("summary", "")).lower()).strip()) for x in data.get("summaries", [])]
_sums = [x for x in _sums if len(x[1]) > 60]
for (a, ta), (b, tb) in itertools.combinations(_sums, 2):
    if abs(len(ta) - len(tb)) < 0.4 * max(len(ta), len(tb)) and difflib.SequenceMatcher(None, ta, tb).ratio() >= 0.82:
        warnings.append(f"summaries of {a} and {b} are almost the same: check that each video has its own description")
print(f"Checked {sum(len(v) for v in data.values())} records.")
for w in warnings:
    print("warning:", w)
for e in errors:
    print("error:", e)
sys.exit(1 if errors else 0)
