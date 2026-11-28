import json, re, subprocess, sys, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

CHANNELS = {"Wemmbu":"@wemmbumc", "ParrotX2":"@ParrotX2", "SpokeIsHere":"@Spokeishere", "FlameFrags":"@FlameFragsMC"}
NS = {"atom":"http://www.w3.org/2005/Atom", "media":"http://search.yahoo.com/mrss/", "yt":"http://www.youtube.com/xml/schemas/2015"}

def get(url):
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 UnstableArchiveBot/2.0"})
    with urllib.request.urlopen(req,timeout=30) as response: return response.read()

def resolve_channel_id(handle):
    page=get("https://www.youtube.com/"+handle).decode("utf-8","ignore")
    for pattern in (r'"channelId"\s*:\s*"(UC[A-Za-z0-9_-]{22})"', r'<meta itemprop="channelId" content="(UC[A-Za-z0-9_-]{22})"'):
        match=re.search(pattern,page)
        if match: return match.group(1)
    raise RuntimeError("Could not resolve channel ID for "+handle)

def full_channel_uploads(handle,creator):
    found=[]
    # Scan Videos, Shorts and Streams separately; deduplicate by video ID below.
    for tab in ("videos","shorts","streams"):
        url="https://www.youtube.com/"+handle+"/"+tab
        cmd=[sys.executable,"-m","yt_dlp","--dump-single-json","--no-warnings","--ignore-errors",url]
        raw=subprocess.check_output(cmd,text=True,stderr=subprocess.PIPE,timeout=420)
        data=json.loads(raw)
        for entry in data.get("entries") or []:
            if not entry or not entry.get("id"): continue
            vid=entry["id"]; uploaded=entry.get("upload_date") or ""
            if not uploaded and entry.get("timestamp"):
                uploaded=datetime.fromtimestamp(entry["timestamp"],timezone.utc).strftime("%Y%m%d")
            date=(uploaded[:4]+"-"+uploaded[4:6]+"-"+uploaded[6:8]) if len(uploaded)==8 else ""
            found.append({"id":"YT-"+vid,"videoId":vid,"title":(entry.get("title") or "Untitled video").strip(),"creator":creator,"date":date,"url":"https://www.youtube.com/watch?v="+vid,"thumbnail":"https://i.ytimg.com/vi/"+vid+"/hqdefault.jpg","description":(entry.get("description") or "")[:12000],"source":"public YouTube "+tab+" tab"})
    if not found: raise RuntimeError("No public videos returned for "+handle)
    return found
def rss_fallback(handle,creator):
    page=get("https://www.youtube.com/"+handle).decode("utf-8","ignore")
    match=re.search(r'"channelId"\s*:\s*"(UC[A-Za-z0-9_-]{22})"',page)
    if not match: raise RuntimeError("Cannot resolve RSS channel ID for "+handle)
    root=ET.fromstring(get("https://www.youtube.com/feeds/videos.xml?channel_id="+match.group(1))); found=[]
    for entry in root.findall("atom:entry",NS):
        vid=entry.findtext("yt:videoId",default="",namespaces=NS)
        if not vid: continue
        found.append({"id":"YT-"+vid,"videoId":vid,"title":entry.findtext("atom:title",default="",namespaces=NS).strip(),"creator":creator,"date":entry.findtext("atom:published",default="",namespaces=NS)[:10],"url":"https://www.youtube.com/watch?v="+vid,"thumbnail":"https://i.ytimg.com/vi/"+vid+"/hqdefault.jpg","source":"RSS fallback: latest feed window only"})
    return found

all_uploads=[]; errors={}
for creator,handle in CHANNELS.items():
    try: found=full_channel_uploads(handle,creator)
    except Exception as error:
        try:
            found=rss_fallback(handle,creator)
            errors[creator]="Full channel scan failed; limited RSS fallback used: "+str(error)[:180]
        except Exception as rss_error:
            errors[creator]="Full scan: "+str(error)[:120]+" | RSS: "+str(rss_error)[:120]
            continue
    all_uploads.extend(found)

unique={v["url"]:v for v in all_uploads}
all_uploads=sorted(unique.values(),key=lambda v:(v.get("date") or "",v["title"]),reverse=True)
terms=("unstable smp","unstable universe","unstable server","unstable")
story=[{k:v for k,v in x.items() if k not in ("source","description")}|{"arc":"Needs arc review"} for x in all_uploads if any(t in (x["title"]+" "+x.get("description","")).lower() for t in terms)]
counts={creator:sum(1 for v in all_uploads if v["creator"]==creator) for creator in CHANNELS}
out={"checkedAt":datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),"creatorVideos":story[:24],"storyVideos":story,"videos":story,"channelCounts":counts,"errors":errors}
Path("latest.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print("All uploads:",len(all_uploads),"channel counts:",counts,"errors:",errors)