#!/usr/bin/env python3
"""AI that reads the Unstable Universe wiki + each video's description and writes the video's information.

For every video that has no real summary (empty, or the auto-written placeholder) or no "important events":
  1. searches the wiki (MediaWiki API) for the video title and its arc, and reads the top pages' text;
  2. gives Gemini ONLY that wiki text + the YouTube description + the archive's own data, and asks for a summary,
     important events (English and Arabic) -- nothing that is not in the text;
  3. saves them to src/data/summaries.json, flagged "ai": true, with the wiki pages used as sources. The app says so.
Hand-written or wiki-imported summaries are never overwritten (only their missing "important events" are filled).
Needs env GEMINI_API_KEY. Optional: WIKI_API_URL (default: the Unstable Universe fandom wiki), AI_LIMIT (videos per run, default 10),
--dry-run to print without saving.
"""
import json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timezone
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "src" / "data"
WIKI = os.environ.get("WIKI_API_URL", "").strip() or "https://unstable-universe-mc.fandom.com/api.php"
KEY = os.environ.get("GEMINI_API_KEY", "").strip()
LIMIT = int(os.environ.get("AI_LIMIT", "10") or 10)
UA = {"User-Agent": "unstable-archive-bot"}
_models = []


def load(n):
    return json.loads((DATA / f"{n}.json").read_text(encoding="utf-8"))


def http(url, body=None, headers=None, timeout=60):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers={**UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())


def _key(t):
    """A title reduced to letters and digits, so quote styles, case and punctuation never matter."""
    return re.sub(r"[^a-z0-9]+", "", str(t).lower().replace("\u2019", "'"))


def wiki_pages(query, n=3, exact=None):
    """[(title, url, text)] for wiki pages.
    exact=<video title>: ONLY the page whose title is that exact title (no search). Searching by a similar title is what made a new video
    get the description of an older video with a nearly identical name (e.g. "10,000 Player ..." and "100,000 Player ...").
    Without exact: a search, used only for the arc's page (context, never the video's own text)."""
    if exact is not None:
        res = http(f"{WIKI}?" + urllib.parse.urlencode({"action": "query", "format": "json", "prop": "extracts|info", "explaintext": 1, "exchars": 3500,
                                                          "inprop": "url", "titles": exact, "redirects": 1}))
        pages = [(p["title"], p.get("canonicalurl", ""), p.get("extract", "")) for p in res.get("query", {}).get("pages", {}).values() if p.get("extract")]
        # a redirect may land on another page: accept it only if the page's own title is the video's title
        return [x for x in pages if _key(x[0]) == _key(exact)]
    found = http(f"{WIKI}?" + urllib.parse.urlencode({"action": "query", "format": "json", "list": "search", "srsearch": query, "srlimit": n}))
    titles = [h["title"] for h in found.get("query", {}).get("search", [])]
    if not titles:
        return []
    res = http(f"{WIKI}?" + urllib.parse.urlencode({"action": "query", "format": "json", "prop": "extracts|info", "explaintext": 1, "exchars": 3500,
                                                      "inprop": "url", "titles": "|".join(titles), "redirects": 1}))
    return [(p["title"], p.get("canonicalurl", ""), p.get("extract", "")) for p in res.get("query", {}).get("pages", {}).values() if p.get("extract")]


def too_similar(text, others):
    """True when a new summary is (nearly) the same as another video's: it must never be saved for two videos."""
    import difflib
    a = re.sub(r"\s+", " ", text.lower()).strip()
    return any(difflib.SequenceMatcher(None, a, re.sub(r"\s+", " ", o.lower()).strip()).ratio() >= 0.82 for o in others if o)


def pick_models():
    if _models:
        return _models
    try:
        data = http("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", headers={"x-goog-api-key": KEY})
        names = [m["name"].split("/")[-1] for m in data.get("models", []) if "generateContent" in m.get("supportedGenerationMethods", [])]
    except Exception as e:  # noqa: BLE001
        print("could not list Gemini models:", e)
        names = []
    _models.extend([n for n in ("gemini-flash-lite-latest", "gemini-flash-latest") if n in names] or ["gemini-2.5-flash"])
    return _models


def gemini(prompt):
    """Tries each model; an overloaded Google (500-504) is retried after a pause, a retired (404) or used-up (429) model is skipped."""
    for model in list(pick_models()):
        for attempt in range(3):
            try:
                out = http(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                           {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"}},
                           {"x-goog-api-key": KEY, "Content-Type": "application/json"}, timeout=120)
                return json.loads(out["candidates"][0]["content"]["parts"][0]["text"])
            except urllib.error.HTTPError as e:
                print(f"  Gemini {model}: HTTP {e.code}" + (f" (try {attempt + 1}/3)" if e.code >= 500 else ""))
                if e.code >= 500 and attempt < 2:
                    time.sleep(15 * (attempt + 1))
                    continue
                if e.code in (404, 429) or e.code >= 500:
                    _models.remove(model)
                    break
                return None
            except Exception as e:  # noqa: BLE001  (timeout, dropped connection, odd answer): try again, then the next model
                print(f"  Gemini {model}: {str(e)[:80]} (try {attempt + 1}/3)")
                if attempt < 2:
                    time.sleep(10)
                    continue
                _models.remove(model)
                break
    return None


def ask(video, arc_title, pages):
    wiki_text = "\n\n".join(f"[{t}]\n{x}" for t, _, x in pages)
    prompt = f"""You write information cards for a fan archive of the Minecraft "Unstable SMP" story server.
Use ONLY the texts below. If they do not clearly describe this video, say less, never guess or invent names, events or outcomes.

VIDEO: "{video['title']}" (uploaded {video['uploadDate']}, arc: {arc_title or 'unknown'})
YOUTUBE DESCRIPTION:
{(video.get('description') or '(none)')[:1500]}

WIKI TEXT:
{wiki_text or '(nothing found)'}

Reply as JSON: {{"relevant": true/false (do the texts really cover this video?), "summary": "2-3 sentences, English", "summaryAr": "same in Arabic",
"events": ["3-5 short key events in English"], "eventsAr": ["the same events in Arabic"]}}"""
    return gemini(prompt)


def main():
    if not KEY:
        print("GEMINI_API_KEY is not set; nothing to do.")
        return 0
    dry = "--dry-run" in sys.argv
    videos, sums, chars, arcs = load("videos"), load("summaries"), load("characters"), load("arcs")
    by_video = {s["videoId"]: s for s in sums}
    arc_title = {a["id"]: a["title"] for a in arcs}
    todo = []
    for v in sorted(videos, key=lambda x: x["uploadDate"], reverse=True):
        s = by_video.get(v["id"])
        weak = not s or s.get("auto") or not (s.get("summary") or "").strip()
        if (weak or not s.get("importantEvents")) and not (s or {}).get("aiAt"):
            todo.append((v, s, weak))
    print(f"{len(todo)} video(s) need information; doing {min(LIMIT, len(todo))}.")
    done = fails = 0
    for v, s, weak in todo[:LIMIT]:
        arc = next((arc_title[a] for a in v.get("arcIds", []) if a in arc_title), "")
        own_pages = []
        try:
            own_pages = wiki_pages(None, exact=v["title"])   # the video's OWN page only, found by its exact title
            pages = own_pages + (wiki_pages(arc, 1) if arc else [])
        except Exception as e:  # noqa: BLE001
            print(f"{v['id']}: wiki unreachable ({str(e)[:80]})")
            pages = []
        if not own_pages:
            print(f"{v['id']}: no wiki page with exactly this title yet, skipped (never guessed from a similar title).")
            continue
        print(f"{v['id']}: {len(pages)} wiki page(s) found")
        r = ask(v, arc, pages)
        if r is None:
            fails += 1
            print(f"{v['id']}: Gemini did not answer.")
            if fails >= 2 or not _models:
                print("Gemini is not answering; stopping for this run.")
                break
            continue
        others = [x.get("summary", "") for x in sums if x.get("videoId") != v["id"]]
        if r.get("summary") and too_similar(r["summary"], others):
            print(f"{v['id']}: the text matches another video's summary, left as is.")
            continue
        if not r.get("relevant") or not r.get("events"):
            print(f"{v['id']}: the texts do not cover this video, left as is.")
            if s is not None:
                s["aiAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            continue
        if s is None:
            s = {"id": f"sum-{v['id']}", "videoId": v["id"], "summary": "", "importantEvents": [], "characterIds": [], "locationIds": []}
            sums.append(s)
            v["summaryId"] = v.get("summaryId") or s["id"]
        if weak:
            s["summary"], s["summaryAr"] = r["summary"].strip(), (r.get("summaryAr") or "").strip()
            s.pop("auto", None)
        if not s.get("importantEvents"):
            s["importantEvents"], s["importantEventsAr"] = [e.strip() for e in r["events"]][:6], [e.strip() for e in r.get("eventsAr", [])][:6]
        text = " ".join([s["summary"], *s["importantEvents"]]).lower()
        s["characterIds"] = sorted(set(s.get("characterIds", [])) | {c["id"] for c in chars if len(c["name"]) >= 4 and c["name"].lower() in text})
        s["ai"], s["source"] = True, s.get("source") or "ai-wiki"
        s["aiSources"] = list({u: {"label": t, "url": u} for t, u, _ in pages if u}.values())[:4]
        s["aiAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        done += 1
        print(f"{v['id']}: written ({v['title'][:50]})")
        time.sleep(4)
    if dry:
        print(json.dumps([s for s in sums if s.get("ai")][:2], ensure_ascii=False, indent=1))
    elif done or any(s.get("aiAt") for s in sums):
        (DATA / "summaries.json").write_text(json.dumps(sums, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        (DATA / "videos.json").write_text(json.dumps(videos, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Done: {done} written.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
