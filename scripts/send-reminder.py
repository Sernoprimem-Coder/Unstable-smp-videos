#!/usr/bin/env python3
"""Reminders about the newest video, plus a "come back" nudge and a weekly digest.

Runs every 30 minutes from .github/workflows/remind-newest.yml. The first push (the "new video" one) is still sent by
update-videos.py + send-push.py; this sends everything after it:

  * REMINDERS about the newest video: 8 in the 12 hours after it came out (30 min, 1 h, 2 h, 3 h, 4.5 h, 6 h, 9 h, 12 h).
    Each one says how long ago it came out ("Uploaded 3 hours ago"). Change OFFSETS_MIN / REMINDERS below to get more or fewer.
  * A NUDGE for a device that has not opened the app for 2 days and missed videos ("3 new videos are waiting").
  * A weekly DIGEST on Fridays ("This week: 4 new videos").

Progress is kept in Firestore (meta/reminders, and "nudgedAt" on the device), so nothing is committed and Netlify is not rebuilt.
Devices only get videos from the creators they chose in Settings. Does nothing (and succeeds) when FIREBASE_SERVICE_ACCOUNT is missing.
Use --dry-run to print what would be sent. FORCE=1 (the workflow's "force" box) sends one test reminder right now.
"""
import importlib.util, json, os, random, sys, time, urllib.parse, urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OFFSETS_MIN = [30, 60, 120, 180, 270, 360, 540, 720]   # minutes after the video came out
MAX_AGE_DAYS = 2            # never remind about an old video (for example the first time this runs)
NUDGE_AFTER_DAYS = 2        # device not opened for this long -> nudge
NUDGE_EVERY_DAYS = 2        # and at most this often
NUDGE_HOURS_UTC = (7, 19)   # only nudge in daytime (10:00-22:00 in Saudi Arabia)
DIGEST_WEEKDAY, DIGEST_HOUR_UTC = 4, 13   # Friday, 16:00 in Saudi Arabia
THROWBACK_HOUR_UTC = 15     # "on this day" once a day, from 18:00 in Saudi Arabia
PICK_WEEKDAY, PICK_HOUR_UTC = 5, 11       # weekend pick: Saturday, 14:00 in Saudi Arabia

# Emoji + short text (English, Arabic), one per reminder. Emojis are only for reminders, not for the first "new video" push.
REMINDERS = [
    ("🔥", "Just came out. Watch it now!", "نزل للتو. شاهده الآن!"),
    ("⏰", "Have you watched it yet?", "هل شاهدته؟"),
    ("👀", "It is waiting for you.", "ما زال بانتظارك."),
    ("🎬", "Everyone is talking about this one.", "الكل يتكلم عنه."),
    ("🍿", "Perfect time to watch it.", "وقت مناسب لمشاهدته."),
    ("⏳", "Still not watched? Don't miss it.", "لم تشاهده بعد؟ لا يفوتك."),
    ("📺", "Your next video to watch.", "فيديوك القادم للمشاهدة."),
    ("🔔", "Last reminder. Watch it today!", "آخر تذكير. شاهده اليوم!"),
]
assert len(REMINDERS) == len(OFFSETS_MIN)


def image_for(vid):
    """The sharpest thumbnail that exists (maxres is missing for some videos), else the normal one."""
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


def read_data():
    d = ROOT / "src" / "data"
    videos = json.loads((d / "videos.json").read_text(encoding="utf-8"))
    creators = {c["id"]: c.get("name", c["id"]) for c in json.loads((d / "creators.json").read_text(encoding="utf-8"))}
    return videos, creators


def shape(v, creators):
    return {"id": v["id"], "title": v["title"], "uploadDate": v["uploadDate"], "creatorId": v["creatorId"], "creator": creators.get(v["creatorId"], "Unstable")}


def newest(videos, creators):
    best = max(enumerate(videos), key=lambda p: (p[1]["uploadDate"], p[0]))[1]
    return shape(best, creators)


def reminder_data(push, site, v, n, started_at):
    """Reminder number n (0-based). `at` is when the video came out: the notification shows "Uploaded 3 hours ago" from it."""
    emoji, en, ar = REMINDERS[n]
    d = push.data_for(site, v, kind="reminder", at_ms=int(started_at * 1000))
    d["title"] = f"{emoji} {v['title']}"
    d["body_en"], d["body_ar"] = en, ar
    d["image"] = image_for(v["id"])
    return d


def due_index(sent, elapsed_min):
    """Index of the reminder to send now, or None. If runs were missed, only the latest due one is sent and the rest are skipped."""
    passed = sum(1 for m in OFFSETS_MIN if elapsed_min >= m)
    return (passed - 1) if passed > sent else None


def wanted(chosen, v, known_ids):
    """Did this device choose the video's creator? No choice (None) means every creator."""
    return not chosen or v["creatorId"] in chosen or v["creatorId"] not in known_ids


def ar_plural(n, one, two, few):
    return one if n == 1 else two if n == 2 else f"{n} {few}" if n <= 10 else f"{n} {one}"


def since_text(days):
    return (f"You haven't opened the archive for {days} days", f"لم تفتح الأرشيف منذ {ar_plural(days, 'يوم', 'يومين', 'أيام')}")


def nudge_data(push, site, missed, days):
    top = missed[0]
    many = len(missed) > 1
    en, ar = since_text(days)
    d = push.data_for(site, top, kind="nudge")
    d.update({
        "title": f"👋 {len(missed)} new Unstable videos are waiting" if many else f"👋 {top['title']}",
        "body_en": en, "body_ar": ar, "url": f"{site}#/videos", "tag": "nudge",
        "image": image_for(top["id"]),
    })
    for k in ("videoId", "creator", "at"):   # not a single-video reminder: no "uploaded ago" line, never shown again after a restart
        d.pop(k, None)
    return d


def digest_data(push, site, week):
    top = week[0]
    names = ", ".join(sorted({v["creator"] for v in week}))
    d = push.data_for(site, top, kind="digest")
    d.update({"title": f"📅 This week: {len(week)} new Unstable video{'s' if len(week) != 1 else ''}",
              "body_en": names, "body_ar": names, "url": f"{site}#/videos", "tag": "digest", "image": image_for(top["id"])})
    for k in ("videoId", "creator", "at"):
        d.pop(k, None)
    return d


def list_devices(push, project, access):
    """{token: {"creators": set or None, "updated": epoch seconds or 0, "nudged": epoch seconds or 0}}."""
    out, page = {}, ""
    while True:
        q = "pageSize=300&mask.fieldPaths=creators&mask.fieldPaths=updatedAt&mask.fieldPaths=nudgedAt" + (f"&pageToken={urllib.parse.quote(page)}" if page else "")
        status, body = push.call("GET", f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/tokens?{q}", access)
        if status != 200:
            print("could not read the device list:", status, str(body)[:200])
            break
        for d in body.get("documents", []):
            f = d.get("fields", {})
            values = f.get("creators", {}).get("arrayValue", {}).get("values", [])
            ts = lambda k: int(datetime.fromisoformat(f[k]["timestampValue"].replace("Z", "+00:00")).timestamp()) if k in f else 0  # noqa: E731
            out[urllib.parse.unquote(d["name"].rsplit("/", 1)[1])] = {"creators": {x.get("stringValue") for x in values} or None, "updated": ts("updatedAt"), "nudged": ts("nudgedAt")}
        page = body.get("nextPageToken", "")
        if not page:
            break
    return out


def send_one(push, project, access, token, data, ttl=3600):
    """True when delivered. A device FCM reports as gone is forgotten."""
    url = f"https://fcm.googleapis.com/v1/projects/{project}/messages:send"
    s, b = push.call("POST", url, access, {"message": {"token": token, "data": data, "webpush": {"headers": {"Urgency": "high", "TTL": str(ttl)}}}})
    if s == 200:
        return True
    if s == 404 or "UNREGISTERED" in json.dumps(b):
        push.call("DELETE", f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/tokens/{urllib.parse.quote(token, safe='')}", access)
    else:
        print("send failed:", s, str(b)[:200])
    return False


def dry_run(push, site, videos, creators):
    v = newest(videos, creators)
    now = time.time()
    print("--- reminder 2 of", len(REMINDERS), "(sent 1 hour after the video came out) ---")
    print(json.dumps(reminder_data(push, site, v, 1, now - 3600), ensure_ascii=False, indent=1))
    missed = [shape(x, creators) for x in sorted(videos, key=lambda x: x["uploadDate"], reverse=True)[:3]]
    print("--- nudge ---")
    print(json.dumps(nudge_data(push, site, missed, 3), ensure_ascii=False, indent=1))
    print("--- digest ---")
    print(json.dumps(digest_data(push, site, missed), ensure_ascii=False, indent=1))
    print("--- on this day ---")
    print(json.dumps(throwback_data(push, site, missed[-1], 1), ensure_ascii=False, indent=1))
    print("--- weekend pick ---")
    print(json.dumps(pick_data(push, site, missed[-1]), ensure_ascii=False, indent=1))


def throwback_data(push, site, v, years):
    ago_en = f"{years} year{'s' if years != 1 else ''} ago"
    ago_ar = "قبل " + ar_plural(years, "سنة", "سنتين", "سنوات")
    d = push.data_for(site, v, kind="throwback")
    d.update({"title": f"📆 On this day, {ago_en}: {v['title']}", "body_en": f"{v['creator']} · Watch it again", "body_ar": f"{v['creator']} · شاهده مرة أخرى · {ago_ar}",
              "tag": "throwback", "image": image_for(v["id"])})
    d.pop("at", None)   # an old video: no "uploaded ago" line, never shown again after a restart
    return d


def pick_data(push, site, v):
    d = push.data_for(site, v, kind="pick")
    d.update({"title": f"🎲 Weekend pick: {v['title']}", "body_en": f"{v['creator']} · From the archive, just for you", "body_ar": f"{v['creator']} · من الأرشيف لك",
              "tag": "pick", "image": image_for(v["id"])})
    d.pop("at", None)
    return d


def main():
    push = load_push()
    site = push.live_url()
    videos, creators = read_data()
    v = newest(videos, creators)
    if "--dry-run" in sys.argv:
        dry_run(push, site, videos, creators)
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
    base = f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents"
    doc = f"{base}/meta/reminders"
    now = int(time.time())
    status, body = push.call("GET", doc, access)
    f = body.get("fields", {}) if status == 200 else {}
    state = {"videoId": f.get("videoId", {}).get("stringValue", ""), "startedAt": int(f.get("startedAt", {}).get("integerValue", 0)),
             "sent": int(f.get("sent", {}).get("integerValue", 0)), "digestOn": f.get("digestOn", {}).get("stringValue", ""),
             "throwbackOn": f.get("throwbackOn", {}).get("stringValue", ""), "pickOn": f.get("pickOn", {}).get("stringValue", ""),
             "publishedAt": int(f.get("publishedAt", {}).get("integerValue", 0))}   # ms; 0 = unknown

    def save():
        fields = {"videoId": {"stringValue": state["videoId"]}, "startedAt": {"integerValue": str(state["startedAt"])},
                  "sent": {"integerValue": str(state["sent"])}, "digestOn": {"stringValue": state["digestOn"]},
                  "throwbackOn": {"stringValue": state["throwbackOn"]}, "pickOn": {"stringValue": state["pickOn"]},
                  "publishedAt": {"integerValue": str(state["publishedAt"])}}
        s, b = push.call("PATCH", doc, access, {"fields": fields})
        if s != 200:
            print("could not save reminder progress:", s, str(b)[:200])

    devices = list_devices(push, project, access)
    known = set(creators)
    print(f"{len(devices)} device(s) subscribed.")

    if os.environ.get("FORCE") == "1":   # manual test run: one reminder right now, whatever the schedule says (shows "Uploaded 3 hours ago")
        test = reminder_data(push, site, v, 1, now - 3 * 3600)
        test.pop("at", None)                                         # the test shows no "Uploaded ... ago" line
        test.update({"title": f"{v['creator']} · {v['title']}", "body_en": "", "body_ar": ""})   # creator next to the title, nothing under it
        ok = sum(1 for t in devices if send_one(push, project, access, t, test))
        print(f"TEST: sent to {ok} of {len(devices)} device(s).")
        return 0

    # 1) reminders about the newest video
    if state["videoId"] != v["id"]:   # a new newest video that send-push.py did not announce: start its 12-hour window now
        age = (datetime.now(timezone.utc).date() - datetime.fromisoformat(v["uploadDate"]).date()).days
        state.update({"videoId": v["id"], "startedAt": now, "publishedAt": 0, "sent": len(OFFSETS_MIN) if age > MAX_AGE_DAYS else 0})
        save()
        print("New newest video:", v["title"], "(no reminders, too old)" if age > MAX_AGE_DAYS else "(reminders start)")
    else:
        n = due_index(state["sent"], (now - state["startedAt"]) / 60)
        if n is None:
            print("No reminder due.")
        else:
            data = reminder_data(push, site, v, n, (state["publishedAt"] / 1000) or state["startedAt"])   # real publish time when known
            ok = sum(1 for t, c in devices.items() if wanted(c["creators"], v, known) and send_one(push, project, access, t, data))
            state["sent"] = n + 1
            save()
            print(f"Reminder {n + 1}/{len(OFFSETS_MIN)} for '{v['title']}': {ok} delivered.")

    clock = datetime.now(timezone.utc)

    # 2) devices that have not opened the app for a while
    if NUDGE_HOURS_UTC[0] <= clock.hour < NUDGE_HOURS_UTC[1]:
        sent = 0
        for t, c in devices.items():
            if not c["updated"] or now - c["updated"] < NUDGE_AFTER_DAYS * 86400 or (c["nudged"] and now - c["nudged"] < NUDGE_EVERY_DAYS * 86400):
                continue
            since = datetime.fromtimestamp(c["updated"], timezone.utc).strftime("%Y-%m-%d")
            missed = [shape(x, creators) for x in sorted(videos, key=lambda x: x["uploadDate"], reverse=True) if x["uploadDate"] > since and wanted(c["creators"], shape(x, creators), known)]
            if not missed:
                continue
            if send_one(push, project, access, t, nudge_data(push, site, missed, (now - c["updated"]) // 86400), ttl=43200):
                sent += 1
                push.call("PATCH", f"{base}/tokens/{urllib.parse.quote(t, safe='')}?updateMask.fieldPaths=nudgedAt", access, {"fields": {"nudgedAt": {"timestampValue": clock.strftime("%Y-%m-%dT%H:%M:%SZ")}}})
        if sent:
            print(f"Nudged {sent} device(s).")

    # 3) weekly digest, once, on Friday afternoon
    today = clock.strftime("%Y-%m-%d")
    if clock.weekday() == DIGEST_WEEKDAY and clock.hour >= DIGEST_HOUR_UTC and state["digestOn"] != today:
        week = [shape(x, creators) for x in sorted(videos, key=lambda x: x["uploadDate"], reverse=True) if (clock.date() - datetime.fromisoformat(x["uploadDate"]).date()).days < 7]
        state["digestOn"] = today
        save()   # mark first: a crash must never send the digest again every 30 minutes
        if week:
            data = digest_data(push, site, week)
            ok = sum(1 for t, c in devices.items() if send_one(push, project, access, t, data, ttl=43200))
            print(f"Weekly digest ({len(week)} videos): {ok} delivered.")

    # 4) "on this day": a video that came out on today's date in an earlier year, once a day
    if clock.hour >= THROWBACK_HOUR_UTC and state["throwbackOn"] != today:
        old = [shape(x, creators) for x in videos if x["uploadDate"][5:] == today[5:] and x["uploadDate"][:4] < today[:4]]
        state["throwbackOn"] = today
        save()
        if old:
            pick = sorted(old, key=lambda x: x["uploadDate"])[0]
            data = throwback_data(push, site, pick, int(today[:4]) - int(pick["uploadDate"][:4]))
            ok = sum(1 for t, c in devices.items() if wanted(c["creators"], pick, known) and send_one(push, project, access, t, data, ttl=43200))
            print(f"On this day ('{pick['title']}'): {ok} delivered.")

    # 5) weekend pick: one video from the archive, every Saturday afternoon
    if clock.weekday() == PICK_WEEKDAY and clock.hour >= PICK_HOUR_UTC and state["pickOn"] != today:
        pool = [shape(x, creators) for x in videos if (clock.date() - datetime.fromisoformat(x["uploadDate"]).date()).days > 14]
        state["pickOn"] = today
        save()
        if pool:
            pick = random.Random(today).choice(pool)   # the same pick for everyone on that day
            data = pick_data(push, site, pick)
            ok = sum(1 for t, c in devices.items() if wanted(c["creators"], pick, known) and send_one(push, project, access, t, data, ttl=43200))
            print(f"Weekend pick ('{pick['title']}'): {ok} delivered.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
