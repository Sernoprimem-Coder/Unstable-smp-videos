import json, re, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

CHANNELS = {
    "Wemmbu": "@wemmbumc",
    "ParrotX2": "@ParrotX2",
    "SpokeIsHere": "@Spokeishere",
    "FlameFrags": "@FlameFragsMC",
}
UA = "Mozilla/5.0 (compatible; UnstableArchiveBot/1.0)"
NS = {"atom":"http://www.w3.org/2005/Atom", "media":"http://search.yahoo.com/mrss/"}
def get(url):
    req=urllib.request.Request(url,headers={"User-Agent":UA})
    with urllib.request.urlopen(req,timeout=25) as r: return r.read()
def channel_id(handle):
    page=get("https://www.youtube.com/"+handle).decode("utf-8","ignore")
    m=re.search(r'"channelId"\s*:\s*"(UC[A-Za-z0-9_-]{22})"',page)
    if not m: m=re.search(r'<meta itemprop="channelId" content="(UC[A-Za-z0-9_-]{22})"',page)
    if not m: raise RuntimeError("Could not resolve channel "+handle)
    return m.group(1)
videos=[]
for creator,handle in CHANNELS.items():
    try:
        cid=channel_id(handle)
        root=ET.fromstring(get("https://www.youtube.com/feeds/videos.xml?channel_id="+cid))
        for entry in root.findall("atom:entry",NS):
            title=(entry.findtext("atom:title",default="",namespaces=NS)).strip()
            desc=entry.findtext("media:group/media:description",default="",namespaces=NS)
            if "unstable smp" not in (title+" "+desc).lower() and "unstable universe" not in (title+" "+desc).lower():
                continue
            vid=entry.findtext("yt:videoId",default="",namespaces={"yt":"http://www.youtube.com/xml/schemas/2015"})
            published=entry.findtext("atom:published",default="",namespaces=NS)
            if not vid: continue
            videos.append({"id":"YT-"+vid,"title":title,"creator":creator,"date":published[:10],"url":"https://www.youtube.com/watch?v="+vid,"arc":"New uploads"})
    except Exception as exc:
        print("Feed warning:",creator,str(exc))
unique={v["url"]:v for v in videos}
out={"checkedAt":datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),"videos":sorted(unique.values(),key=lambda x:x["date"],reverse=True)}
Path("latest.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print("Saved",len(out["videos"]),"matching uploads")
