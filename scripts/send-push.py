#!/usr/bin/env python3
"""Send a push notification (video name, who uploaded it, thumbnail, app icon) for each video found by update-videos.py,
through Firebase Cloud Messaging (free).

Reads .added-videos.json (written by update-videos.py). Needs the secret FIREBASE_SERVICE_ACCOUNT: the whole JSON key of a
Firebase service account (Firebase console > Project settings > Service accounts > Generate new private key), saved as a GitHub
repo secret. Device tokens are read from the Firestore collection "tokens" (the app writes them when someone turns
notifications on). Tokens FCM reports as gone are deleted.
Does nothing (and succeeds) when the secret is missing, so the workflow never fails because push is not set up.
Devices can choose creators (field "creators" on their token); devices without it get everything.
--admin sends the notifications asked for in Owner tools; --admin-pending only checks (exit 0 = there is something).
Use --dry-run to print what would be sent (no secret or network needed).
Needs: pip install google-auth requests
"""
import json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIVE = "https://unstable-archive.netlify.app/"
MAX_SEPARATE = 3   # more than this in one run -> one summary notification instead of a burst
SCOPES = ["https://www.googleapis.com/auth/firebase.messaging", "https://www.googleapis.com/auth/datastore"]


def live_url():
    m = re.search(r"liveUrl:\s*'([^']+)'", (ROOT / "src/app/AppConfig.js").read_text(encoding="utf-8"))
    return (m.group(1) if m else LIVE).rstrip("/") + "/"


def creator_icon(site, v):
    """The creator's picture as the notification icon (like YouTube), or the app icon when there is none."""
    cid = v.get("creatorId") or ""
    if cid and (ROOT / "public" / "avatars" / f"{cid}.png").exists():
        return f"{site}avatars/{cid}.png"
    return f"{site}icons/notify-icon-192.png"


def data_for(site, v, kind="video", at_ms=None):
    """FCM data messages only carry strings. The service worker (public/sw.js) turns this into the notification:
    the creator picture, the video picture, the title and the line "Creator . Uploaded 3 hours ago" (worked out from `at`)."""
    return {
        "title": v["title"],
        "body_en": f"New video from {v['creator']}",
        "body_ar": f"فيديو جديد من {v['creator']}",
        "url": f"{site}#/videos/{v['id']}?play=1",
        "icon": creator_icon(site, v),
        "badge": f"{site}icons/badge-96.png",
        "image": f"https://i.ytimg.com/vi/{v['id']}/hqdefault.jpg",
        "tag": f"video-{v['id']}",
        "videoId": v["id"],
        "creator": v["creator"],
        "kind": kind,
        "at": str(at_ms or v.get("publishedAt") or int(time.time() * 1000)),   # when the video really came out (ms)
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
    """{device token: set of chosen creator ids, or None for all}."""
    out, page = {}, ""
    while True:
        q = "pageSize=300&mask.fieldPaths=lang&mask.fieldPaths=creators" + (f"&pageToken={urllib.parse.quote(page)}" if page else "")
        status, body = call("GET", f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/tokens?{q}", token)
        if status != 200:
            print("could not read the device list:", status, str(body)[:200])
            break
        for d in body.get("documents", []):
            values = d.get("fields", {}).get("creators", {}).get("arrayValue", {}).get("values", [])
            out[urllib.parse.unquote(d["name"].rsplit("/", 1)[1])] = {x.get("stringValue") for x in values} or None
        page = body.get("nextPageToken", "")
        if not page:
            break
    return out


def creator_ids():
    """{creator name: id} from the built-in data."""
    creators = json.loads((ROOT / "src/data/creators.json").read_text(encoding="utf-8"))
    return {c.get("name", c["id"]): c["id"] for c in creators}


def wanted(videos, chosen, known):
    """The videos one device asked for. A creator the choice list never offered is always included."""
    if not chosen:
        return videos
    out = []
    for v in videos:
        cid = v.get("creatorId") or known.get(v["creator"])
        if cid in chosen or cid not in known.values():
            out.append(v)
    return out


def collapse(videos):
    if len(videos) <= MAX_SEPARATE:
        return videos
    return [{**videos[-1], "title": f"{len(videos)} new Unstable videos", "creator": ", ".join(sorted({v["creator"] for v in videos}))}]


def sign_in():
    raw = os.environ.get("FIREBASE_SERVICE_ACCOUNT", "").strip()
    if not raw:
        print("Push not set up (secret FIREBASE_SERVICE_ACCOUNT missing). Skipping.")
        return None
    try:
        from google.oauth2 import service_account
        from google.auth.transport.requests import Request
        info = json.loads(raw)
        creds = service_account.Credentials.from_service_account_info(info, scopes=SCOPES)
        creds.refresh(Request())
    except Exception as e:  # noqa: BLE001
        print("Could not sign in with the service account:", e)   # never fail the data update because of a notification
        return None
    return info["project_id"], creds.token


def deliver(project, access, vids, site):
    """Send each device the videos it asked for."""
    tokens = list_tokens(project, access)
    print(f"{len(tokens)} device(s) subscribed.")
    known = creator_ids()
    send_url = f"https://fcm.googleapis.com/v1/projects/{project}/messages:send"
    ok = gone = skipped = 0
    for t, chosen in tokens.items():
        items = collapse(wanted(vids, chosen, known))
        if not items:
            skipped += 1
        for v in items:
            msg = {"message": {"token": t, "data": data_for(site, v), "webpush": {"headers": {"Urgency": "high", "TTL": "86400"}}}}
            status, body = call("POST", send_url, access, msg)
            if status == 200:
                ok += 1
            elif status == 404 or "UNREGISTERED" in json.dumps(body):
                gone += 1   # the browser removed this subscription: forget the device
                call("DELETE", f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/tokens/{urllib.parse.quote(t, safe='')}", access)
                break
            else:
                print("send failed:", status, str(body)[:200])
    titles = ", ".join(f"'{v['title']}'" for v in vids)
    print(f"sent {titles}: {ok} delivered, {gone} removed, {skipped} device(s) did not choose these creators")


def mark_started(project, access, v):
    """Tells scripts/send-reminder.py the exact moment this video was announced, so its reminders count from here."""
    doc = f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/meta/reminders"
    fields = {"videoId": {"stringValue": v["id"]}, "startedAt": {"integerValue": str(int(time.time()))}, "sent": {"integerValue": "0"},
              "publishedAt": {"integerValue": str(int(v.get("publishedAt") or time.time() * 1000))}}
    status, body = call("PATCH", doc, access, {"fields": fields})
    if status != 200:
        print("could not start the reminder window:", status, str(body)[:200])


def admin_requests():
    """Requests saved by Owner tools in the public document archive/overrides, from the last 24 hours."""
    cfg = (ROOT / "src/app/AppConfig.js").read_text(encoding="utf-8")
    project = re.search(r"projectId:\s*'([^']+)'", cfg).group(1)
    key = re.search(r"apiKey:\s*'([^']+)'", cfg).group(1)
    url = f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/archive/overrides?key={key}"
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            data = json.loads(json.loads(r.read().decode())["fields"]["data"]["stringValue"])
    except Exception as e:  # noqa: BLE001
        print("Could not read Owner tools requests:", e)
        return []
    cutoff = (time.time() - 86400) * 1000
    return [n for n in data.get("notify") or []
            if isinstance(n, dict) and n.get("rid") and re.fullmatch(r"[\w-]{11}", str(n.get("id", "")))
            and n.get("title") and n.get("at", 0) > cutoff]


def send_admin():
    requests_ = admin_requests()
    if not requests_:
        return 0
    signed = sign_in()
    if not signed:
        return 0
    project, access = signed
    state_url = f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/archive/notify-state"
    status, body = call("GET", state_url, access)
    if status not in (200, 404):
        print("Could not read what was already sent:", status, str(body)[:200])
        return 0
    sent = json.loads(body.get("fields", {}).get("sent", {}).get("stringValue", "[]")) if status == 200 else []
    todo = [n for n in requests_ if n["rid"] not in sent]
    if not todo:
        print("Owner tools: nothing new to send.")
        return 0
    # mark first, then send: a crash must never send the same notification again every 5 minutes
    status, body = call("PATCH", state_url, access, {"fields": {"sent": {"stringValue": json.dumps((sent + [n["rid"] for n in todo])[-100:])}}})
    if status != 200:
        print("Could not mark the request as sent, so nothing was sent:", status, str(body)[:200])
        return 0
    site = live_url()
    for n in todo:   # one at a time: the owner asked for each of these
        deliver(project, access, [{"id": n["id"], "title": str(n["title"]), "creatorId": n.get("creatorId"), "creator": str(n.get("creator", ""))}], site)
    return 0


def main():
    if "--admin-pending" in sys.argv:
        return 0 if admin_requests() else 1
    if "--admin" in sys.argv:
        return send_admin()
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
    if dry:
        for v in collapse(vids):
            print(json.dumps({"message": {"token": "<device token>", "data": data_for(site, v), "webpush": {"headers": {"Urgency": "high", "TTL": "86400"}}}}, ensure_ascii=False, indent=1))
        return 0
    signed = sign_in()
    if not signed:
        return 0
    deliver(*signed, vids, site)
    mark_started(*signed, max(vids, key=lambda v: (v["uploadDate"], v["id"])))
    f.unlink(missing_ok=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
