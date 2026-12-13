#!/usr/bin/env python3
"""Find which YouTube comments the video's creator gave a heart ("liked by the creator") and save them to public/hearted.json:
{ "videoId": ["commentId", ...] }. The YouTube Data API does not report hearts, but yt-dlp reads them (field is_favorited).

Runs every 30 minutes from .github/workflows/update-hearts.yml for the newest videos (most comments are on those).
A video that cannot be read this time keeps what it had. Writes the file only when something changed.
Use --dry-run to read and print without writing. Needs: pip install yt-dlp
"""
import json, os, sys, time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "hearted.json"
NEWEST = int(os.environ.get("HEART_VIDEOS", "12"))      # how many of the newest videos to look at
FRESH_DAYS = 3                                          # videos this new are also read in "newest first" order (new comments get hearts fast)


def hearted(video_id, sort, max_comments):
    """Ids of the comments (and replies) with the creator's heart. Raises when YouTube cannot be read."""
    from yt_dlp import YoutubeDL
    opts = {"quiet": True, "no_warnings": True, "skip_download": True, "getcomments": True,
            "extractor_args": {"youtube": {"max_comments": [str(max_comments), "all", "100", "3"], "comment_sort": [sort]}}}
    with YoutubeDL(opts) as ydl:
        info = ydl.extract_info(f"https://www.youtube.com/watch?v={video_id}", download=False)
    return {c["id"] for c in (info.get("comments") or []) if c.get("is_favorited") and c.get("id")}


def main():
    dry = "--dry-run" in sys.argv
    videos = json.loads((ROOT / "src/data/videos.json").read_text(encoding="utf-8"))
    videos.sort(key=lambda v: (v["uploadDate"], v["id"]), reverse=True)
    saved = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    result = dict(saved)
    today = datetime.now(timezone.utc).date()
    for v in videos[:NEWEST]:
        fresh = (today - datetime.fromisoformat(v["uploadDate"]).date()).days <= FRESH_DAYS
        ids, ok, failed = set(), False, False
        for sort, limit in ([("top", 400), ("new", 150)] if fresh else [("top", 400)]):
            try:
                ids |= hearted(v["id"], sort, limit)
                ok = True
            except Exception as e:  # noqa: BLE001
                failed = True
                print(f"  {v['id']}: could not read the {sort} comments ({str(e)[:120]})")
        if ok:
            result[v["id"]] = sorted(ids | set(saved.get(v["id"], [])) if failed else ids)   # half-read: keep what was known
            print(f"{v['id']}: {len(ids)} comment(s) liked by the creator")
        time.sleep(2)
    result = {k: x for k, x in result.items() if x}
    text = json.dumps(result, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"
    if dry:
        print(text)
        return 0
    if not OUT.exists() or OUT.read_text(encoding="utf-8") != text:
        OUT.write_text(text, encoding="utf-8")
        print("hearted.json updated.")
    else:
        print("No changes.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
