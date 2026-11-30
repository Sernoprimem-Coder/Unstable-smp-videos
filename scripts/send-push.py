#!/usr/bin/env python3
"""Send a push notification (video name, who uploaded it, thumbnail, app icon) for each video found by update-videos.py,
through Firebase Cloud Messaging (free).

Reads .added-videos.json (written by update-videos.py). Needs the secret FIREBASE_SERVICE_ACCOUNT: the whole JSON key of a
Firebase service account (Firebase console > Project settings > Service accounts > Generate new private key), saved as a GitHub
repo secret. Device tokens are read from the Firestore collection "tokens" (the app writes them when someone turns
notifications on). Tokens FCM reports as gone are deleted.
Does nothing (and succeeds) when the secret is missing, so the workflow never fails because push is not set up.
Use --dry-run to print what would be sent (no secret or network needed).
Needs: pip install google-auth requests
"""
import json, os, re, sys, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIVE = "https://unstable-archive.netlify.app/"
MAX_SEPARATE = 3   # more than this in one run -> one summary notification instead of a burst
SCOPES = ["https://www.googleapis.com/auth/firebase.messaging", "https://www.googleapis.com/auth/datastore"]


def live_url():
    m = re.search(r"liveUrl:\s*'([^']+)'", (ROOT / "src/app/AppConfig.js").read_text(encoding="utf-8"))
    return (m.group(1) if m else LIVE).rstrip("/") + "/"


def data_for(site, v):
    """FCM data messages only carry strings. The service worker (public/sw.js) turns this into the notification."""
    return {
        "title": v["title"],
        "body_en": f"Uploaded by {v['creator']}",
        "body_ar": f"رفعه {v['creator']}",
        "url": f"{site}#/videos/{v['id']}",
        "icon": f"{site}icons/notify-icon-192.png",
        "badge": f"{site}icons/badge-96.png",
        "image": f"https://i.ytimg.com/vi/{v['id']}/hqdefault.jpg",
        "tag": f"video-{v['id']}",
    }


def call(method, url, token, body=None):
    req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read().decode() or "{}")
        except Exception:  # noqa: BLE001
            return e.code, {}


def list_tokens(project, token):
    out, page = [], ""
    while True:
        q = "pageSize=300&mask.fieldPaths=lang" + (f"&pageToken={urllib.parse.quote(page)}" if page else "")
        status, body = call("GET", f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/tokens?{q}", token)
        if status != 200:
            print("could not read the device list:", status, str(body)[:200])
            break
        out += [urllib.parse.unquote(d["name"].rsplit("/", 1)[1]) for d in body.get("documents", [])]
        page = body.get("nextPageToken", "")
        if not page:
            break
    return out


def main():
    dry = "--dry-run" in sys.argv
    f = ROOT / ".added-videos.json"
    if not f.exists():
        print("No new videos to announce.")
        return 0
    vids = json.loads(f.read_text(encoding="utf-8"))
    if not vids:
        return 0
    site = live_url()
    vids.sort(key=lambda v: v["uploadDate"])
    items = vids if len(vids) <= MAX_SEPARATE else [{**vids[-1], "title": f"{len(vids)} new Unstable videos", "creator": ", ".join(sorted({v['creator'] for v in vids}))}]
    if dry:
        for v in items:
            print(json.dumps({"message": {"token": "<device token>", "data": data_for(site, v), "webpush": {"headers": {"Urgency": "high", "TTL": "86400"}}}}, ensure_ascii=False, indent=1))
        return 0
    raw = os.environ.get("FIREBASE_SERVICE_ACCOUNT", "").strip()
    if not raw:
        print("Push not set up (secret FIREBASE_SERVICE_ACCOUNT missing). Skipping.")
        return 0
    try:
        from google.oauth2 import service_account
        from google.auth.transport.requests import Request
        info = json.loads(raw)
        creds = service_account.Credentials.from_service_account_info(info, scopes=SCOPES)
        creds.refresh(Request())
    except Exception as e:  # noqa: BLE001
        print("Could not sign in with the service account:", e)   # never fail the data update because of a notification
        return 0
    project, access = info["project_id"], creds.token
    tokens = list_tokens(project, access)
    print(f"{len(tokens)} device(s) subscribed.")
    send_url = f"https://fcm.googleapis.com/v1/projects/{project}/messages:send"
    for v in items:
        ok = gone = 0
        for t in tokens:
            msg = {"message": {"token": t, "data": data_for(site, v), "webpush": {"headers": {"Urgency": "high", "TTL": "86400"}}}}
            status, body = call("POST", send_url, access, msg)
            if status == 200:
                ok += 1
            elif status == 404 or "UNREGISTERED" in json.dumps(body):
                gone += 1   # the browser removed this subscription: forget the device
                call("DELETE", f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/tokens/{urllib.parse.quote(t, safe='')}", access)
            else:
                print("send failed:", status, str(body)[:200])
        print(f"sent '{v['title']}': {ok} delivered, {gone} removed")
        tokens = [t for t in tokens]  # tokens removed above simply fail the same way next time, which is harmless
    f.unlink(missing_ok=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
