#!/usr/bin/env python3
"""Remind everyone about the newest video: 5 reminders in the 12 hours after it appears (1h, 3h, 6h, 9h, 12h).

Runs every 30 minutes from .github/workflows/remind-newest.yml. The first push (the "new video" one) is still sent by
update-videos.py + send-push.py; this only sends the follow-up reminders. Progress is kept in Firestore (meta/reminders),
so nothing is committed and Netlify is not rebuilt. Does nothing (and succeeds) when FIREBASE_SERVICE_ACCOUNT is missing.
Use --dry-run to print the next reminder without sending anything.
"""
import importlib.util, json, os, sys, time, urllib.parse
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OFFSETS_MIN = [60, 180, 360, 540, 720]   # 5 reminders inside 12 hours
MAX_AGE_DAYS = 2                         # never remind about an old video (e.g. the first time this runs)

# Emoji, short text (English, Arabic). Emojis are only for reminders, not for the first "new video" push.
REMINDERS = [
    ("🔥", "Out now. Watch it!", "نزل الآن. شاهده!"),
    ("⏰", "Have you watched it yet?", "هل شاهدته؟"),
    ("👀", "Still waiting for you.", "ما زال بانتظارك."),
    ("🎬", "Everyone is talking about this one.", "الكل يتكلم عنه."),
    ("⏳", "Don't miss it!", "لا تفوّته!"),
]


def ar_hours(h):
    return "ساعة" if h == 1 else "ساعتين" if h == 2 else f"{h} ساعات" if h <= 10 else f"{h} ساعة"


def image_for(vid):
    """The sharpest thumbnail that exists (maxres is missing for some videos), else the normal one."""
    import urllib.request
    try:
        r = urllib.request.Request(f"https://i.ytimg.com/vi/{vid}/maxresdefault.jpg", method="HEAD")
        with urllib.request.urlopen(r, timeout=10) as resp:
            if resp.status == 200:
                return f"https://i.ytimg.com/vi/{vid}/maxresdefault.jpg"
    except Exception:  # noqa: BLE001
        pass
    return f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"


def load_push():
    spec = importlib.util.spec_from_file_location("send_push", ROOT / "scripts" / "send-push.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def newest():
    videos = json.loads((ROOT / "src/data/videos.json").read_text(encoding="utf-8"))
    creators = {c["id"]: c["name"] for c in json.loads((ROOT / "src/data/creators.json").read_text(encoding="utf-8"))}
    best = max(enumerate(videos), key=lambda p: (p[1]["uploadDate"], p[0]))[1]
    return {"id": best["id"], "title": best["title"], "uploadDate": best["uploadDate"], "creator": creators.get(best["creatorId"], "Unstable")}


def reminder_data(push, site, v, n):
    emoji, en, ar = REMINDERS[n]
    hours = OFFSETS_MIN[n] // 60   # the reminder is sent about this long after the video appeared
    d = push.data_for(site, v)
    d["title"] = f"{emoji} {v['creator']} · {v['title']}"
    d["body_en"] = f"{en} Posted {hours}h ago"
    d["body_ar"] = f"{ar} نُشر قبل {ar_hours(hours)}"
    d["image"] = image_for(v["id"])
    d["url"] = d["url"] + "?play=1"   # the app starts the video when it opens from a reminder
    d["tag"] = f"remind-{v['id']}"   # same tag: each reminder replaces the one before instead of stacking
    return d


def due_index(sent, elapsed_min):
    """Index of the reminder to send now, or None. If runs were missed, only one is sent and the rest are skipped."""
    passed = sum(1 for m in OFFSETS_MIN if elapsed_min >= m)
    return (passed - 1) if passed > sent else None


def main():
    push = load_push()
    v, site = newest(), push.live_url()
    if "--dry-run" in sys.argv:
        print(json.dumps({"message": {"token": "<device token>", "data": reminder_data(push, site, v, 0)}}, ensure_ascii=False, indent=1))
        return 0
    raw = os.environ.get("FIREBASE_SERVICE_ACCOUNT", "").strip()
    if not raw:
        print("Push not set up (secret FIREBASE_SERVICE_ACCOUNT missing). Skipping.")
        return 0
    try:
        from google.oauth2 import service_account
        from google.auth.transport.requests import Request
        info = json.loads(raw)
        creds = service_account.Credentials.from_service_account_info(info, scopes=push.SCOPES)
        creds.refresh(Request())
    except Exception as e:  # noqa: BLE001
        print("Could not sign in with the service account:", e)
        return 0
    project, access = info["project_id"], creds.token
    doc = f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/meta/reminders"
    now = int(time.time())
    status, body = push.call("GET", doc, access)
    f = body.get("fields", {}) if status == 200 else {}
    state = {"videoId": f.get("videoId", {}).get("stringValue", ""), "startedAt": int(f.get("startedAt", {}).get("integerValue", 0)), "sent": int(f.get("sent", {}).get("integerValue", 0))}

    def save():
        s, b = push.call("PATCH", doc, access, {"fields": {"videoId": {"stringValue": state["videoId"]}, "startedAt": {"integerValue": str(state["startedAt"])}, "sent": {"integerValue": str(state["sent"])}}})
        if s != 200:
            print("could not save reminder progress:", s, str(b)[:200])

    if os.environ.get("FORCE") == "1":   # manual test run: send one reminder right now, ignore the schedule
        tokens = push.list_tokens(project, access)
        send_url = f"https://fcm.googleapis.com/v1/projects/{project}/messages:send"
        ok = sum(1 for t in tokens if push.call("POST", send_url, access, {"message": {"token": t, "data": reminder_data(push, site, v, 0), "webpush": {"headers": {"Urgency": "high", "TTL": "3600"}}}})[0] == 200)
        print(f"TEST: sent to {ok} of {len(tokens)} device(s).")
        return 0
    if state["videoId"] != v["id"]:   # a new newest video: start its 12-hour reminder window now
        age = (datetime.now(timezone.utc).date() - datetime.fromisoformat(v["uploadDate"]).date()).days
        state = {"videoId": v["id"], "startedAt": now, "sent": len(OFFSETS_MIN) if age > MAX_AGE_DAYS else 0}
        save()
        print("New newest video:", v["title"], "(no reminders, too old)" if age > MAX_AGE_DAYS else "(reminders start)")
        return 0
    n = due_index(state["sent"], (now - state["startedAt"]) / 60)
    if n is None:
        print("No reminder due.")
        return 0
    tokens = push.list_tokens(project, access)
    send_url = f"https://fcm.googleapis.com/v1/projects/{project}/messages:send"
    ok = 0
    for t in tokens:
        s, b = push.call("POST", send_url, access, {"message": {"token": t, "data": reminder_data(push, site, v, n), "webpush": {"headers": {"Urgency": "high", "TTL": "3600"}}}})
        if s == 200:
            ok += 1
        elif s == 404 or "UNREGISTERED" in json.dumps(b):
            push.call("DELETE", f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/tokens/{urllib.parse.quote(t, safe='')}", access)
        else:
            print("send failed:", s, str(b)[:200])
    state["sent"] = n + 1
    save()
    print(f"Reminder {n + 1}/{len(OFFSETS_MIN)} for '{v['title']}': {ok} delivered.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
