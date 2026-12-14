#!/usr/bin/env python3
"""Find new Unstable SMP videos on the four creators' channels and add them to src/data/videos.json.

Uses yt-dlp (no API key needed). Channel handles come from creators.json ("handle").
Only the Videos and Streams tabs are scanned, so Shorts are excluded. A video counts as an
Unstable SMP video when its title or description mentions Unstable SMP / Server / Universe, or when other evidence adds up
(USMP tag/hashtag, community timeline, creator's Unstable playlist, arc and character names), or (optional, needs the
GEMINI_API_KEY secret) when Gemini with Google Search confirms it belongs to the Unstable SMP.
Existing records (arcs, summaries, tags) are never overwritten; new ones start with no arc.
"""
import json, os, re, subprocess, sys, time, urllib.error, urllib.request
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
    found, errors, channel_id = {}, {}, ""
    for tab in ("videos", "streams"):
        try:
            data = json.loads(ytdlp(["--dump-single-json", "--flat-playlist", "--playlist-end", DEPTH,
                                     f"https://www.youtube.com/{handle}/{tab}"], 240))
            cid = data.get("channel_id") or data.get("uploader_id") or ""
            if re.fullmatch(r"UC[\w-]{22}", cid or ""):
                channel_id = cid
            for e in data.get("entries") or []:
                vid = (e or {}).get("id")
                if vid and len(vid) == 11:
                    found[vid] = e
        except Exception as err:  # noqa: BLE001
            errors[tab] = str(err).replace("\n", " ")[:200]
    return found, errors, channel_id


def rss_details(channel_id):
    """Title, date and description of a channel's newest videos from its public RSS feed. YouTube's bot check does not block
    this, so it is the fallback when yt-dlp cannot open a video page. No duration there (filled in later from the timeline)."""
    import xml.etree.ElementTree as ET
    ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "m": "http://search.yahoo.com/mrss/"}
    req = urllib.request.Request(f"https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}",
                                 headers={"User-Agent": "Mozilla/5.0 (unstable-archive-updater)"})
    out = {}
    with urllib.request.urlopen(req, timeout=30) as r:
        root = ET.fromstring(r.read())
    for e in root.findall("a:entry", ns):
        vid = (e.findtext("yt:videoId", "", ns) or "").strip()
        full = e.findtext("a:published", "", ns) or ""
        pub = full[:10].replace("-", "")
        try:
            stamp = int(datetime.fromisoformat(full.replace("Z", "+00:00")).timestamp())
        except ValueError:
            stamp = 0
        if vid and len(pub) == 8:
            out[vid] = {"id": vid, "title": (e.findtext("a:title", "", ns) or "").strip(),
                        "description": e.findtext("m:group/m:description", "", ns) or "",
                        "upload_date": pub, "timestamp": stamp, "tags": [], "from_rss": True}
    return out


def details(ids):
    out = {}
    for i in range(0, len(ids), 20):
        urls = [f"https://www.youtube.com/watch?v={v}" for v in ids[i:i + 20]]
        try:
            raw = ytdlp(["--dump-json", "--skip-download", "--no-playlist", *urls], 300)
        except subprocess.CalledProcessError as err:
            # One bad video (premiere, members only) makes yt-dlp exit with an error: keep the ones it did read.
            raw = err.output or ""
            print("warning: some videos could not be read:", str(err.stderr or "").strip()[-600:])
        except Exception as err:  # noqa: BLE001
            print("warning: could not read video details:", str(err)[:200])
            continue
        for line in raw.splitlines():
            try:
                m = json.loads(line)
                out[m["id"]] = m
            except Exception:  # noqa: BLE001
                pass
    return out


# ---- evidence checks (no AI needed) ----------------------------------------------------------------------------
# Each check adds points. 6 or more = clearly an Unstable video. Less = not enough, so the optional AI check decides.
STRONG = 6
SHORT = re.compile(r"(?<![a-z0-9])(?:usmp|u[\s-]smp)(?![a-z0-9])", re.I)      # "USMP", "U SMP", "U-SMP"
UNSTABLE_WORD = re.compile(r"unstable", re.I)                                   # in the video's tags / #hashtags / playlist names
TIMELINE_URL = "https://raw.githubusercontent.com/unstable-atlas/timeline/main/data/poster.json"


class Context:
    """Things the checks need. Slow ones are fetched only when a video is not already clear, and only once per run."""

    def __init__(self):
        self._timeline = None
        self._playlists = {}
        self.chars = sorted({c.get("name", "").strip() for c in load("characters") if len(c.get("name", "").strip()) >= 4})
        arcs = set()
        for a in load("arcs"):
            t = (a.get("title") or "").strip()
            for name in (t, re.sub(r"\s+arc$", "", t, flags=re.I)):
                if len(name) >= 5:
                    arcs.add(name)
        self.arcs = sorted(arcs)

    def timeline_ids(self):
        """Video ids listed by the community timeline project (the one the archive already imports from)."""
        if self._timeline is None:
            self._timeline = set()
            try:
                req = urllib.request.Request(TIMELINE_URL, headers={"User-Agent": "unstable-archive-updater"})
                with urllib.request.urlopen(req, timeout=30) as r:
                    self._timeline = set(re.findall(r'"youtube"\s*:\s*"([\w-]{11})"', r.read().decode("utf-8", "replace")))
            except Exception as err:  # noqa: BLE001
                print("timeline check unavailable:", str(err)[:100])
        return self._timeline

    def playlist_ids(self, handle):
        """Video ids inside this creator's playlists whose name contains 'Unstable'."""
        if handle not in self._playlists:
            ids = set()
            try:
                data = json.loads(ytdlp(["--dump-single-json", "--flat-playlist", f"https://www.youtube.com/{handle}/playlists"], 120))
                for e in data.get("entries") or []:
                    if UNSTABLE_WORD.search((e or {}).get("title") or "") and (e or {}).get("id"):
                        sub = json.loads(ytdlp(["--dump-single-json", "--flat-playlist",
                                                f"https://www.youtube.com/playlist?list={e['id']}"], 120))
                        ids |= {x["id"] for x in (sub.get("entries") or []) if x and x.get("id")}
            except Exception as err:  # noqa: BLE001
                print(f"playlist check unavailable for {handle}:", str(err)[:100])
            self._playlists[handle] = ids
        return self._playlists[handle]


def evidence(vid, m, creator, ctx):
    """Returns (points, reasons). Cheap checks first; slow ones only if the video is not clear yet."""
    text = f"{m.get('title', '')} {m.get('description', '')}"
    if STORY.search(text):
        return 10, ["title or description says Unstable SMP"]
    points, why = 0, []
    tags = " ".join(m.get("tags") or [])
    if SHORT.search(f"{text} {tags}"):
        points += 6; why.append("uses the short name (USMP / U SMP)")
    if UNSTABLE_WORD.search(tags) or re.search(r"#unstable\w*", text, re.I):
        points += 6; why.append("has an Unstable tag or hashtag")
    if points < STRONG and vid in ctx.timeline_ids():
        points += 10; why.append("listed in the community timeline")
    if points < STRONG and creator.get("handle") and vid in ctx.playlist_ids(creator["handle"]):
        points += 10; why.append("is in the creator's Unstable playlist")
    if points < STRONG:                      # weak hints: only count together with other evidence or the AI
        low = text.lower()
        arc = [a for a in ctx.arcs if a.lower() in low]
        names = [n for n in ctx.chars if re.search(rf"(?<!\w){re.escape(n.lower())}(?!\w)", low)]
        if arc:
            points += 3; why.append(f"mentions the arc {arc[0]}")
        if names:
            points += min(2 * len(names), 4); why.append("mentions Unstable characters: " + ", ".join(names[:3]))
    return points, why


# ---- optional AI check (Gemini + Google Search) --------------------------------------------------
# A video whose title/description does not say "Unstable SMP" can still be an Unstable video. When the GitHub secret
# GEMINI_API_KEY is set, Gemini is asked (with Google Search switched on) whether the video belongs to the Unstable SMP.
# Only a clear YES adds the video. Without the key, or on any error, nothing changes. Answers are remembered in
# .ai-checked.json (kept between runs by the workflow's cache step) so each video is only checked once. The same file
# remembers which videos were already looked at, so a 5-minute schedule does not re-read every channel video each time.
GEMINI_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash").strip()
AI_MAX = int(os.environ.get("AI_MAX", "30") or 30)      # most AI checks per run
CACHE = Path(__file__).resolve().parent.parent / ".ai-checked.json"
VERDICT = re.compile(r"VERDICT:\s*(YES|NO|UNSURE)", re.I)
_ai = {"calls": 0, "stop": False}


RECHECK = int(os.environ.get("RECHECK_HOURS", "3") or 3) * 3600   # a video that was not added is looked at again after this long


def load_cache():
    """{"ai": {video id: "yes"/"no"}, "seen": {video id: time it was last looked at}}"""
    try:
        d = json.loads(CACHE.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        d = {}
    now = time.time()
    return {"ai": d.get("ai", {}), "seen": {k: t for k, t in d.get("seen", {}).items() if now - t < 14 * 86400}}


def model_candidates():
    """Google retires model names (HTTP 404) and gives each model its own free quota (HTTP 429). Ask which models exist now and
    list them best first: Google's always-current aliases, then the newest numbered ones, plain flash before flash-lite."""
    try:
        req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", headers={"x-goog-api-key": GEMINI_KEY})
        with urllib.request.urlopen(req, timeout=60) as r:
            models = json.loads(r.read().decode()).get("models", [])
    except Exception as err:  # noqa: BLE001
        print("AI check: could not list Gemini models:", err)
        return []
    names = [m.get("name", "").split("/")[-1] for m in models if "generateContent" in m.get("supportedGenerationMethods", [])]
    out = [a for a in ("gemini-flash-latest", "gemini-flash-lite-latest") if a in names]
    for kind in ("flash", "flash-lite"):   # numbered ones only: no preview, image, tts, live
        found = sorted(((float(m.group(1)), n) for n in names for m in [re.fullmatch(rf"gemini-(\d+(?:\.\d+)?)-{kind}", n)] if m), reverse=True)
        out += [n for _, n in found]
    return out


def gemini(parts, search):
    """One Gemini call. Returns the answer text, or None on any problem. A retired model (404) or a used-up quota (429) moves on to the next model."""
    global GEMINI_MODEL
    body = {"contents": [{"parts": parts}], "generationConfig": {"temperature": 0}}
    if search:
        body["tools"] = [{"google_search": {}}]
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent",
        data=json.dumps(body).encode(), method="POST",
        headers={"Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            data = json.loads(r.read().decode())
        return "".join(p.get("text", "") for p in data["candidates"][0]["content"]["parts"])
    except urllib.error.HTTPError as e:
        try:
            msg = str(json.loads(e.read().decode()).get("error", {}).get("message", ""))[:300]
        except Exception:  # noqa: BLE001
            msg = ""
        print(f"AI check: Gemini ({GEMINI_MODEL}) answered HTTP {e.code} {msg}".strip())
        if e.code in (404, 429):
            wait = re.search(r"retry in ([\d.]+)s", msg, re.I)
            if e.code == 429 and wait and float(wait.group(1)) <= 45 and _ai.get("waited") != GEMINI_MODEL:   # a per-minute limit: wait it out once
                _ai["waited"] = GEMINI_MODEL
                time.sleep(float(wait.group(1)) + 1)
                return gemini(parts, search)
            _ai.setdefault("tried", set()).add(GEMINI_MODEL)
            if "list" not in _ai:
                _ai["list"] = model_candidates()
            nxt = next((m for m in _ai["list"] if m not in _ai["tried"]), None)
            if nxt:
                print(f"AI check: switching model {GEMINI_MODEL} -> {nxt}")
                GEMINI_MODEL = nxt
                return gemini(parts, search)
        if e.code in (400, 401, 403, 429):      # bad key / quota used up on every model: stop asking for this run
            _ai["stop"] = True
        return None
    except Exception as err:  # noqa: BLE001
        print("AI check failed:", str(err)[:150])
        return None


def verdict_of(text):
    m = VERDICT.findall(text or "")
    return m[-1].upper() if m else None


def ask_ai(vid, m, creator, why):
    url = f"https://www.youtube.com/watch?v={vid}"
    facts = (f"Channel: {creator}\nTitle: {m.get('title', '')}\nUpload date: {m.get('upload_date', '')}\n"
             f"URL: {url}\nDescription: {(m.get('description') or '')[:700]}\n"
             f"Hints found so far (may be weak): {'; '.join(why) or 'none'}")
    rules = ("The Unstable SMP is a Minecraft story server (also called Unstable Server or Unstable Universe) played by "
             "several YouTube creators, each uploading their own point of view. Decide if this video is an episode, stream "
             "or clip from that server. A video about another Minecraft world, another game or general content is NO. "
             "Answer YES only when you have clear evidence. If you cannot tell, answer UNSURE. "
             "Write one short reason, then a final line exactly like: VERDICT: YES  or  VERDICT: NO  or  VERDICT: UNSURE")
    v = verdict_of(gemini([{"text": f"{rules}\n\nUse Google Search to check.\n\n{facts}"}], True))
    if v == "UNSURE" and not _ai["stop"]:      # second look: let Gemini watch the video itself
        v = verdict_of(gemini([{"file_data": {"file_uri": url}}, {"text": f"{rules}\n\nWatch this video.\n\n{facts}"}], False))
    return {"YES": True, "NO": False}.get(v)


def ai_is_unstable(vid, m, creator, cache, why=()):
    if not GEMINI_KEY or _ai["stop"]:
        return False
    if vid in cache:
        return cache[vid] == "yes"
    if _ai["calls"] >= AI_MAX:
        return False                            # checked on a later run
    _ai["calls"] += 1
    verdict = ask_ai(vid, m, creator, list(why))
    if verdict is None:
        return False                            # no clear answer: not added, asked again next run
    cache[vid] = "yes" if verdict else "no"
    print(f"AI check {vid} ({creator}): {'YES, adding' if verdict else 'no'} - {m.get('title', '')[:70]}")
    return verdict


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
    published_ms = {}
    cache = load_cache()
    ctx = Context()

    for c in creators:
        handle = c.get("handle")
        if not handle:
            print(f"Skipping {c['id']}: no handle")
            continue
        found, errors, channel_id = scan(handle)
        channel_id = c.get("channelId") or channel_id
        if errors:
            problems.append(f"{c['id']}: {errors}")
        now = time.time()
        new_ids = [v for v in found if v not in known and now - cache["seen"].get(v, 0) > RECHECK]
        meta = details(new_ids)
        missing = [v for v in new_ids if v not in meta]
        if missing and channel_id:
            try:
                feed = rss_details(channel_id)
                for v in missing:
                    if v in feed:
                        meta[v] = feed[v]
                        print(f"  ~ {v}: YouTube blocked its page, using the channel's RSS feed instead")
            except Exception as err:  # noqa: BLE001
                print(f"warning: RSS feed for {c['id']} failed: {str(err)[:150]}")
        elif missing:
            print(f"warning: {c['id']}: no channel id, so the RSS fallback could not run")
        for vid in new_ids:
            m = meta.get(vid)
            if not m:
                print(f"  - {vid}: SKIPPED, YouTube gave no details for it (premiere, live stream, members-only or bot check)")
                continue
            points, why = evidence(vid, m, c, ctx)
            if points < STRONG:
                ok = ai_is_unstable(vid, m, c.get("name", c["id"]), cache["ai"], why)
                if not GEMINI_KEY or vid in cache["ai"]:
                    cache["seen"][vid] = now          # a final answer: look again only after RECHECK
                if not ok:
                    print(f"  - {vid}: SKIPPED, not enough proof it is Unstable SMP ({points} points, needs {STRONG}). Title: {m.get('title','')[:70]}")
                    continue
                why.append("AI (Gemini + Google Search) confirmed it")
            print(f"  + {vid}: {'; '.join(why)}")
            date = iso_date(m)
            if not date:
                print(f"  - {vid}: SKIPPED, no upload date from YouTube (live or premiere not finished)")
                continue
            videos.append({"id": vid, "legacyId": "", "title": m["title"].strip(), "creatorId": c["id"], "uploadDate": date,
                           "duration": fmt(m["duration"]) if m.get("duration") else "", "thumbnail": "", "arcIds": [],
                           "tags": [], "summaryId": None, "description": (m.get("description") or "")[:400],
                           "sourceUrl": f"https://www.youtube.com/watch?v={vid}", "verified": True, "autoAdded": True})
            known.add(vid)
            added.append(vid)
            published_ms[vid] = int(m.get("timestamp") or 0) * 1000   # exact publish time, for "Uploaded 3 hours ago" in notifications
        print(f"{c['id']}: scanned {len(found)}, new to us {len(new_ids)}: {', '.join(new_ids[:6]) or 'none'}, story videos added so far {len(added)}")

    CACHE.write_text(json.dumps(cache), encoding="utf-8")
    print(f"AI checks this run: {_ai['calls']}")

    if added:
        # remembered for scripts/send-push.py (not committed: .gitignore)
        creator_name = {c["id"]: c.get("name", c["id"]) for c in creators}
        by_id = {v["id"]: v for v in videos}
        (DATA.parent.parent / ".added-videos.json").write_text(json.dumps(
            [{"id": i, "title": by_id[i]["title"], "creator": creator_name.get(by_id[i]["creatorId"], by_id[i]["creatorId"]),
              "creatorId": by_id[i]["creatorId"], "publishedAt": published_ms.get(i) or None,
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
