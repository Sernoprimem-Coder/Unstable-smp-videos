import json
import re
import subprocess
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

CHANNELS = {
    "Wemmbu": "@wemmbumc",
    "ParrotX2": "@ParrotX2",
    "SpokeIsHere": "@Spokeishere",
    "FlameFrags": "@FlameFragsMC",
}
NS = {
    "atom": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
}

def get(url):
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 UnstableArchiveBot/3.0"},
    )
    with urllib.request.urlopen(request, timeout=35) as response:
        return response.read()

def resolve_channel_id(handle):
    page = get("https://www.youtube.com/" + handle).decode("utf-8", "ignore")
    patterns = (
        r'"channelId"\s*:\s*"(UC[A-Za-z0-9_-]{22})"',
        r'"externalId"\s*:\s*"(UC[A-Za-z0-9_-]{22})"',
        r'<meta itemprop="channelId" content="(UC[A-Za-z0-9_-]{22})"',
    )
    for pattern in patterns:
        match = re.search(pattern, page)
        if match:
            return match.group(1)
    raise RuntimeError("Could not resolve the official channel ID for " + handle)

def normalize_entry(entry, creator, source):
    video_id = entry.get("id") or entry.get("url")
    if not video_id:
        return None
    video_id = str(video_id).split("v=")[-1].split("&")[0]
    if len(video_id) != 11:
        return None
    uploaded = entry.get("upload_date") or entry.get("release_date") or ""
    timestamp = entry.get("timestamp") or entry.get("release_timestamp")
    if not uploaded and timestamp:
        uploaded = datetime.fromtimestamp(
            timestamp, timezone.utc
        ).strftime("%Y%m%d")
    if len(uploaded) == 8 and uploaded.isdigit():
        date = uploaded[:4] + "-" + uploaded[4:6] + "-" + uploaded[6:8]
    else:
        date = (entry.get("published") or "")[:10]
    title = (entry.get("title") or "").strip()
    if not title:
        return None
    duration = entry.get("duration")
    try:
        duration_seconds = int(float(duration)) if duration is not None else None
    except (TypeError, ValueError):
        duration_seconds = None
    chapters = []
    for chapter in entry.get("chapters") or []:
        try:
            start_time = float(chapter.get("start_time"))
        except (TypeError, ValueError, AttributeError):
            continue
        chapter_title = str(chapter.get("title") or "").strip()
        if start_time >= 0 and chapter_title:
            chapters.append({
                "start_time": int(start_time),
                "title": chapter_title,
            })
    return {
        "id": "YT-" + video_id,
        "videoId": video_id,
        "title": title,
        "creator": creator,
        "date": date,
        "url": "https://www.youtube.com/watch?v=" + video_id,
        "thumbnail": "https://i.ytimg.com/vi/" + video_id + "/hqdefault.jpg",
        "description": (entry.get("description") or "")[:12000],
        "durationSeconds": duration_seconds,
        "chapters": chapters,
        "source": source,
    }

def scan_channel_tabs(handle, creator):
    found = {}
    errors = {}
    # Scan standard Videos and Streams only. Shorts are intentionally excluded from the archive.
    for tab in ("videos", "streams"):
        url = "https://www.youtube.com/" + handle + "/" + tab
        command = [
            sys.executable, "-m", "yt_dlp",
            "--dump-single-json", "--no-warnings", "--ignore-errors",
            "--flat-playlist", "--playlist-end", "100", url,
        ]
        try:
            raw = subprocess.check_output(
                command, text=True, stderr=subprocess.PIPE, timeout=240
            )
            data = json.loads(raw)
            entries = data.get("entries") or []
            for entry in entries:
                if not entry:
                    continue
                item = normalize_entry(entry, creator, "YouTube " + tab + " tab")
                if item:
                    found[item["videoId"]] = item
            if not entries:
                errors[tab] = "No public entries returned"
        except Exception as error:
            errors[tab] = str(error).replace("\n", " ")[:220]
    return list(found.values()), errors

def rss_fallback(handle, creator):
    channel_id = resolve_channel_id(handle)
    root = ET.fromstring(get(
        "https://www.youtube.com/feeds/videos.xml?channel_id=" + channel_id
    ))
    found = []
    for entry in root.findall("atom:entry", NS):
        video_id = entry.findtext("yt:videoId", default="", namespaces=NS)
        if not video_id:
            continue
        title = entry.findtext("atom:title", default="", namespaces=NS).strip()
        published = entry.findtext("atom:published", default="", namespaces=NS)
        item = normalize_entry(
            {"id": video_id, "title": title, "published": published},
            creator,
            "Official YouTube channel RSS",
        )
        if item:
            found.append(item)
    return found

def enrich_missing_dates(items):
    # Flat channel playlists often omit dates. Fetch full metadata only for
    # candidate story videos, in batches, so old uploads cannot masquerade
    # as fresh updates.
    by_id = {item["videoId"]: item for item in items}
    targets = [item for item in items if not item.get("date") or not item.get("description") or not item.get("durationSeconds")]
    for offset in range(0, len(targets), 20):
        batch = targets[offset:offset + 20]
        command = [
            sys.executable, "-m", "yt_dlp",
            "--dump-json", "--skip-download", "--no-warnings",
            "--ignore-errors", "--no-playlist",
        ] + [item["url"] for item in batch]
        try:
            raw = subprocess.check_output(
                command, text=True, stderr=subprocess.PIPE, timeout=300
            )
        except Exception:
            continue
        for line in raw.splitlines():
            try:
                metadata = json.loads(line)
            except Exception:
                continue
            video_id = metadata.get("id")
            item = by_id.get(video_id)
            if not item:
                continue
            enriched = normalize_entry(
                metadata, item["creator"], "YouTube video metadata"
            )
            if enriched:
                if enriched.get("date"):
                    item["date"] = enriched["date"]
                if enriched.get("description"):
                    item["description"] = enriched["description"]
                if enriched.get("durationSeconds"):
                    item["durationSeconds"] = enriched["durationSeconds"]
                if enriched.get("chapters"):
                    item["chapters"] = enriched["chapters"]
    return items

def is_story_video(item):
    text = (item.get("title", "") + " " + item.get("description", "")).lower()
    # Do not match the word "unstable" by itself; require the SMP/server context.
    return bool(re.search(
        r"\bunstable\s*(?:smp|server|universe)\b", text
    ))

previous = {}
try:
    previous = json.loads(Path("latest.json").read_text(encoding="utf-8"))
except Exception:
    previous = {}

all_uploads = []
channel_status = {}
errors = {}

for creator, handle in CHANNELS.items():
    uploads, tab_errors = scan_channel_tabs(handle, creator)
    method = "full channel tabs"
    ok = bool(uploads)
    if not uploads:
        try:
            uploads = rss_fallback(handle, creator)
            method = "official channel RSS (latest-feed window only)"
            ok = bool(uploads)
        except Exception as error:
            tab_errors["rss"] = str(error).replace("\n", " ")[:240]
    if not uploads:
        # Preserve known items for a failed channel, but mark them as cached and
        # never represent them as a successful live scan.
        cached = [
            item for item in previous.get("storyVideos", [])
            if item.get("creator") == creator
        ]
        uploads = [dict(item, source="cached previous feed") for item in cached]
    for item in uploads:
        all_uploads.append(item)
    channel_status[creator] = {
        "ok": ok,
        "method": method if ok else "cached only / unavailable",
        "itemsFound": len(uploads),
        "tabErrors": tab_errors,
    }
    if tab_errors:
        errors[creator] = tab_errors

unique = {}
for item in all_uploads:
    unique[item["videoId"]] = item
all_uploads = list(unique.values())
# Enrich only likely story episodes, not every ordinary creator upload.
enrich_missing_dates([item for item in all_uploads if is_story_video(item)])
all_uploads = sorted(
    unique.values(),
    key=lambda item: (item.get("date") or "", item.get("title") or ""),
    reverse=True,
)

story = []
for item in all_uploads:
    if not is_story_video(item):
        continue
    clean = {key: value for key, value in item.items()
             if key != "source"}
    if item.get("videoId") == "ji_ljyIrGxg":
        clean["arc"] = "The Invisible Mafia Arc — Spoke’s Complete Perspective"
        clean["duration"] = "11:54:22"
    else:
        clean["arc"] = "Unassigned"
    story.append(clean)

counts = {
    creator: sum(1 for item in all_uploads if item["creator"] == creator)
    for creator in CHANNELS
}
output = {
    "checkedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
    "creatorVideos": story[:24],
    "storyVideos": story,
    "videos": story,
    "channelCounts": counts,
    "channelStatus": channel_status,
    "errors": errors,
    "rules": {
        "creatorAttribution": "Official channel handle that supplied the video",
        "storyFilter": "Title or description must mention Unstable SMP, Unstable Server, or Unstable Universe; YouTube Shorts are excluded (only Videos and Streams tabs are scanned)",
        "liveWindowDays": 45,
    },
}
Path("latest.json").write_text(
    json.dumps(output, ensure_ascii=False, indent=2) + "\n",
    encoding="utf-8",
)
print("Story videos:", len(story))
print("Channel counts:", counts)
print("Channel status:", json.dumps(channel_status, ensure_ascii=False))
