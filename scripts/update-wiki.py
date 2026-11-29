#!/usr/bin/env python3
"""Refresh cached wiki extracts for wiki.json entries that have a pageTitle.

Requires env WIKI_API_URL (a verified MediaWiki api.php endpoint). Exits cleanly if it is unset.
"""
import json, os, sys, urllib.parse, urllib.request
from datetime import datetime, timezone
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "src" / "data"
API = os.environ.get("WIKI_API_URL", "").strip()


def fetch(title):
    q = urllib.parse.urlencode({
        "action": "query", "format": "json", "titles": title, "redirects": 1, "prop": "extracts|pageimages|info",
        "exintro": 1, "explaintext": 1, "piprop": "thumbnail", "pithumbsize": 600, "inprop": "url",
    })
    req = urllib.request.Request(f"{API}?{q}", headers={"User-Agent": "unstable-archive-bot"})
    with urllib.request.urlopen(req, timeout=30) as r:
        page = next(iter(json.load(r)["query"]["pages"].values()))
    if "missing" in page:
        raise LookupError("page not found")
    return {"extract": page.get("extract", ""), "image": page.get("thumbnail", {}).get("source", ""),
            "url": page.get("canonicalurl", ""), "lastUpdated": page.get("touched", ""),
            "fetchedAt": datetime.now(timezone.utc).isoformat()}


def main():
    if not API:
        print("WIKI_API_URL is not set; skipping wiki refresh.")
        return 0
    path = DATA / "wiki.json"
    wiki = json.loads(path.read_text(encoding="utf-8"))
    refreshed = 0
    for a in wiki:
        if not a.get("pageTitle"):
            continue
        try:
            new = fetch(a["pageTitle"])
        except Exception as e:  # noqa: BLE001
            print(f"{a['id']}: {e}")
            continue
        old = a.get("cache") or {}
        if (old.get("extract"), old.get("lastUpdated")) != (new["extract"], new["lastUpdated"]):
            refreshed += 1
        a["cache"] = new
    path.write_text(json.dumps(wiki, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if refreshed:
        up = DATA / "updates.json"
        updates = json.loads(up.read_text(encoding="utf-8"))
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        updates.append({"id": f"wiki-{today}-{len(updates)}", "date": today, "type": "wiki",
                        "title": f"{refreshed} wiki articles refreshed", "description": "Cached wiki extracts updated.", "videoIds": []})
        up.write_text(json.dumps(updates, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Refreshed {refreshed} articles.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
