#!/usr/bin/env python3
"""Fill empty "description" fields in src/data/videos.json from each video's YouTube description.

Uses yt-dlp (no API key). Only videos whose description is empty are touched; existing text is never overwritten.
The first ~900 characters are kept, with link-only lines and "subscribe / follow" boilerplate removed.
The app shows this text on each video page under "From the video description".
"""
import json, re, subprocess, sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "src" / "data" / "videos.json"
NOISE = re.compile(r"(https?://|^\s*[-–•]?\s*(follow|subscribe|join|discord|twitter|instagram|tiktok|merch|music|sponsor|business|credits?)\b)", re.I)


def clean(text):
    lines = [l.strip() for l in (text or "").replace("\r", "").split("\n")]
    keep = [l for l in lines if l and not NOISE.search(l)]
    return " ".join(keep)[:900].strip()


def fetch(ids):
    out = {}
    for i in range(0, len(ids), 20):
        urls = [f"https://www.youtube.com/watch?v={v}" for v in ids[i:i + 20]]
        try:
            raw = subprocess.check_output([sys.executable, "-m", "yt_dlp", "--no-warnings", "--ignore-errors", "--dump-json",
                                           "--skip-download", "--no-playlist", *urls], text=True, stderr=subprocess.PIPE, timeout=600)
        except Exception as err:  # noqa: BLE001
            print("warning:", str(err)[:160])
            continue
        for line in raw.splitlines():
            try:
                m = json.loads(line)
                out[m["id"]] = m.get("description") or ""
            except Exception:  # noqa: BLE001
                pass
    return out


def main():
    videos = json.loads(DATA.read_text(encoding="utf-8"))
    todo = [v["id"] for v in videos if not (v.get("description") or "").strip()]
    print(f"{len(todo)} videos without a description")
    got = fetch(todo)
    filled = 0
    for v in videos:
        if v["id"] in got:
            d = clean(got[v["id"]])
            if d:
                v["description"] = d
                filled += 1
    DATA.write_text(json.dumps(videos, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Filled {filled} descriptions.")


if __name__ == "__main__":
    sys.exit(main())
