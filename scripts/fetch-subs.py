#!/usr/bin/env python3
"""Save every creator's current subscriber count to public/subs.json: { "spokeishere": 4310000, ..., "_at": ms }.
The key is the channel handle in lower case, without the @. The app reads this file straight from the repo (no redeploy) and shows it
next to the creator, whenever the live YouTube lookup does not answer.

First the official YouTube API when the secret YT_API_KEY is set (exact and reliable), then yt-dlp (exact number when YouTube gives it), then the public channel page ("4.31M subscribers").
A creator that cannot be read this time keeps its old number. Writes the file only when a number changed.
Use --dry-run to print without writing. Needs: pip install yt-dlp
"""
import json, os, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "subs.json"
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
SCALE = {"": 1, "K": 1_000, "M": 1_000_000, "B": 1_000_000_000}


def parse_count(text):
    """'4.31M subscribers' -> 4310000, '12,345 subscribers' -> 12345, anything else -> 0."""
    m = re.search(r"([\d][\d.,]*)\s*([KMB]?)\s*subscribers", text or "", re.I)
    if not m:
        return 0
    raw, unit = m.group(1), m.group(2).upper()
    try:
        value = float(raw.replace(",", "")) if unit else float(raw.replace(",", ""))
    except ValueError:
        return 0
    return int(round(value * SCALE[unit]))


def via_api(handle):
    """The official YouTube Data API (needs the repo secret YT_API_KEY). The most reliable way; YouTube rounds big counts to 3 digits."""
    key = os.environ.get("YT_API_KEY", "").strip()
    if not key:
        return 0
    url = "https://www.googleapis.com/youtube/v3/channels?" + urllib.parse.urlencode({"part": "statistics", "forHandle": "@" + handle, "key": key})
    with urllib.request.urlopen(url, timeout=30) as r:
        data = json.loads(r.read().decode("utf-8"))
    items = data.get("items") or []
    stats = (items[0].get("statistics") if items else None) or {}
    if stats.get("hiddenSubscriberCount"):
        return 0
    return int(stats.get("subscriberCount") or 0)


def via_ytdlp(handle):
    from yt_dlp import YoutubeDL
    opts = {"quiet": True, "no_warnings": True, "skip_download": True, "extract_flat": True, "playlistend": 1}
    with YoutubeDL(opts) as ydl:
        info = ydl.extract_info(f"https://www.youtube.com/@{handle}", download=False)
    who = str(info.get("uploader_id") or info.get("channel_id") or info.get("id") or "").lstrip("@").lower()
    if who and who != handle.lower() and not who.startswith("uc"):
        return 0   # not this channel
    return int(info.get("channel_follower_count") or 0)


def via_page(handle):
    req = urllib.request.Request(f"https://www.youtube.com/@{handle}", headers={
        "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9", "Cookie": "CONSENT=YES+1; SOCS=CAI"})
    with urllib.request.urlopen(req, timeout=30) as r:
        html = r.read().decode("utf-8", "replace")
    for m in re.finditer(re.escape("@" + handle), html, re.I):
        n = parse_count(html[m.start(): m.start() + 300])
        if n > 0:
            return n
    return 0


def read(handle):
    for name, fn in (("api", via_api), ("yt-dlp", via_ytdlp), ("page", via_page)):
        try:
            n = fn(handle)
            if n > 0:
                return n, name
        except Exception as e:   # blocked, offline, changed page: try the next way
            print(f"  {name} failed for @{handle}: {str(e)[:120]}")
    return 0, ""


def main():
    dry = "--dry-run" in sys.argv
    creators = json.loads((ROOT / "src/data/creators.json").read_text(encoding="utf-8"))
    saved = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    result = dict(saved)
    for c in creators:
        handle = (c.get("handle") or "").lstrip("@")
        if not handle:
            continue
        n, how = read(handle)
        key = handle.lower()
        print(f"@{handle}: {n if n else 'could not read (kept ' + str(saved.get(key, 'nothing')) + ')'}" + (f" via {how}" if how else ""))
        if n > 0:
            result[key] = n
    fresh = {k: v for k, v in result.items() if k != "_at" and saved.get(k) != v}
    if len(fresh) >= 2 and len(set(fresh.values())) == 1:
        print("Every channel gave the same number - that cannot be right. Keeping the old numbers.")
        return 0
    changed = {k: v for k, v in result.items() if k != "_at"} != {k: v for k, v in saved.items() if k != "_at"}
    if not changed:
        print("No changes.")
        return 0
    result["_at"] = int(time.time() * 1000)
    if dry:
        print(json.dumps(result, indent=2))
        return 0
    OUT.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print("Saved", OUT.relative_to(ROOT))
    return 0


if __name__ == "__main__":
    sys.exit(main())
