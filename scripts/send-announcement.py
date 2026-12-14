#!/usr/bin/env python3
"""Sends the owner's announcement (Firestore archive/announcement) once, to devices that follow that creator."""
import importlib.util, json
from pathlib import Path

spec = importlib.util.spec_from_file_location("push", Path(__file__).with_name("send-push.py"))
push = importlib.util.module_from_spec(spec)
spec.loader.exec_module(push)


def main():
    auth = push.sign_in()
    if not auth:
        return
    project, token = auth
    url = f"https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/archive/announcement"
    status, doc = push.call("GET", url, token)
    if status != 200:
        print("No announcement.")
        return
    f = doc.get("fields", {})
    a = json.loads(f["data"]["stringValue"])
    if not a.get("push") or f.get("sentId", {}).get("stringValue") == a["id"]:
        print("Nothing new to send.")
        return
    # Mark first, so a failed run never sends the same message twice.
    status, _ = push.call("PATCH", url + "?updateMask.fieldPaths=sentId", token, {"fields": {"sentId": {"stringValue": a["id"]}}})
    if status != 200:
        print("Could not mark as sent; not sending.", status)
        return
    v = {"id": a["videoId"], "title": a["title"], "creator": a["creator"], "creatorId": a["creatorId"]}
    data = push.data_for(push.live_url(), v, "announce")
    data.update(at="", tag=f"announce-{a['id']}")
    if a.get("message"):
        data.update(body_en=a["message"], body_ar=a["message"])
    send = f"https://fcm.googleapis.com/v1/projects/{project}/messages:send"
    known = push.creator_ids().values()
    sent = 0
    for device, chosen in push.list_tokens(project, token).items():
        if chosen and a["creatorId"] in known and a["creatorId"] not in chosen:
            continue
        status, _ = push.call("POST", send, token, {"message": {"token": device, "data": data, "webpush": {"headers": {"Urgency": "high", "TTL": "86400"}}}})
        sent += status == 200
    print(f"Sent to {sent} device(s).")


main()
