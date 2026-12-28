#!/usr/bin/env python3
"""Gemini WATCHES each video and writes a detailed summary, timed moments and who appears.
Free Gemini accounts may send about 8 hours of YouTube a day, so this does a few videos per run, newest first."""
import difflib, importlib.util, json, os, pathlib, re, sys, time, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "data"
KEY = os.environ.get("GEMINI_API_KEY", "")
MODELS = [m for m in [os.environ.get("GEMINI_MODEL"), "gemini-3.6-flash", "gemini-3.7-flash"] if m]
# MAX_HOURS: video hours this run may use. MAX_AGE_DAYS: only videos uploaded that recently (quick runs), 0 = all (nightly).
DAY_SECONDS, LONGEST = int(float(os.environ.get("MAX_HOURS") or 5) * 3600), int(2.7 * 3600)
MAX_AGE = int(os.environ.get("MAX_AGE_DAYS") or 0)
SINCE = time.strftime("%Y-%m-%d", time.gmtime(time.time() - MAX_AGE * 86400)) if MAX_AGE else ""

spec = importlib.util.spec_from_file_location("ai_summaries", ROOT / "scripts" / "ai-summaries.py")
ai = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ai)


def load(name):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def seconds(text):
    if not re.fullmatch(r"(\d+:)?\d{1,2}:\d{2}", str(text)):
        return None
    total = 0
    for part in str(text).split(":"):
        total = total * 60 + int(part)
    return total


def watch(video, wiki, names):
    prompt = f"""Watch this Minecraft story video ("{video['title']}") and report only what it really shows. Never guess.
Return JSON: {{"summary": "5 to 8 sentences with the important events in order",
"moments": [{{"t": "M:SS or H:MM:SS", "text": "what happens, one sentence"}}],
"characters": ["names of players who appear or take part in THIS video"]}}
Give 6 to 14 moments with accurate times. Known player names (use these spellings): {", ".join(names)}.
Wiki page of this exact video, for spelling and context only (may be empty): {wiki[:3000]}"""
    body = {"contents": [{"parts": [{"file_data": {"file_uri": f"https://www.youtube.com/watch?v={video['id']}"}}, {"text": prompt}]}],
            "generationConfig": {"responseMimeType": "application/json", "mediaResolution": "MEDIA_RESOLUTION_LOW", "temperature": 0.2}}
    error = None
    for model in MODELS:
        try:
            req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                                         data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": KEY})
            with urllib.request.urlopen(req, timeout=900) as res:
                return json.load(res)["candidates"][0]["content"]["parts"][0]["text"]
        except Exception as e:
            error = e
    raise error


def main():
    if not KEY:
        sys.exit("GEMINI_API_KEY is missing")
    videos, sums, chars = load("videos"), load("summaries"), load("characters")
    by_video = {s["videoId"]: s for s in sums}
    names = {c["name"].lower(): c["id"] for c in chars}
    used, done = 0, 0
    for v in sorted(videos, key=lambda x: str(x.get("uploadDate", "")), reverse=True):
        if str(v.get("uploadDate", "")) < SINCE:
            continue
        s = by_video.get(v["id"])
        length = seconds(v.get("duration")) or 0
        if not s or s.get("moments") or not 0 < length <= LONGEST or used + length > DAY_SECONDS:
            continue
        try:
            pages = ai.wiki_pages(None, exact=v["title"])
            result = json.loads(watch(v, pages[0][2] if pages else "", [c["name"] for c in chars]))
            text = result["summary"].strip()
            moments = [{"t": m["t"], "text": m["text"].strip()} for m in result["moments"]
                       if seconds(m.get("t")) is not None and seconds(m["t"]) <= length and m.get("text")]
            others = [x["summary"] for x in sums if x is not s]
            if len(text.split()) < 50 or len(moments) < 3 or any(difflib.SequenceMatcher(None, text, o).ratio() > 0.8 for o in others):
                print(f"{v['id']}: answer was thin or copied another video, left as is")
                continue
        except Exception as e:
            print(f"{v['id']}: {e}")
            if "429" in str(e):
                break
            continue
        s.update(summary=text, summaryAr="", moments=moments, auto=False, ai=True)
        who = sorted({names[n.lower()] for n in result.get("characters", []) if n.lower() in names})
        if who:
            s["characterIds"] = who
        used += length
        done += 1
        (DATA / "summaries.json").write_text(json.dumps(sums, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"{v['id']}: watched ({len(moments)} moments, {len(who)} players)")
        time.sleep(30)
    print(f"Done: {done} videos.")


if __name__ == "__main__":
    main()
