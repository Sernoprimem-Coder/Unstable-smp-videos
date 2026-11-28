import json, re, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
CHANNELS={"Wemmbu":"@wemmbumc","ParrotX2":"@ParrotX2","SpokeIsHere":"@Spokeishere","FlameFrags":"@FlameFragsMC"}
CHANNEL_IDS={"SpokeIsHere":"UCk2uxbWi5py_iJXaEsh2YRA"}
NS={"atom":"http://www.w3.org/2005/Atom","media":"http://search.yahoo.com/mrss/","yt":"http://www.youtube.com/xml/schemas/2015"}
def get(url):
 req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 UnstableArchiveBot/1.1"})
 with urllib.request.urlopen(req,timeout=30) as r:return r.read()
def channel_id(handle):
 page=get("https://www.youtube.com/"+handle).decode("utf-8","ignore")
 for p in [r'"channelId"\s*:\s*"(UC[A-Za-z0-9_-]{22})"',r'<meta itemprop="channelId" content="(UC[A-Za-z0-9_-]{22})"']:
  m=re.search(p,page)
  if m:return m.group(1)
 raise RuntimeError("Could not resolve channel ID: "+handle)
videos=[];errors={}
for creator,handle in CHANNELS.items():
 try:
  cid=CHANNEL_IDS.get(creator) or channel_id(handle);root=ET.fromstring(get("https://www.youtube.com/feeds/videos.xml?channel_id="+cid))
  for e in root.findall("atom:entry",NS):
   title=e.findtext("atom:title",default="",namespaces=NS).strip()
   desc=e.findtext("media:group/media:description",default="",namespaces=NS)
   vid=e.findtext("yt:videoId",default="",namespaces=NS)
   date=e.findtext("atom:published",default="",namespaces=NS)[:10]
   if vid:videos.append({"id":"YT-"+vid,"title":title,"creator":creator,"date":date,"url":"https://www.youtube.com/watch?v="+vid,"description":desc[:500]})
 except Exception as ex:errors[creator]=str(ex)
unique={v["url"]:v for v in videos}
all_uploads=sorted(unique.values(),key=lambda v:v["date"],reverse=True)
terms=("unstable smp","unstable universe","unstable server","unstable")
story=[{k:v for k,v in x.items() if k!="description"}|{"arc":"New uploads"} for x in all_uploads if any(t in (x["title"]+" "+x["description"]).lower() for t in terms)]
out={"checkedAt":datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),"creatorVideos":[{k:v for k,v in x.items() if k!="description"} for x in all_uploads],"storyVideos":story,"videos":story,"errors":errors}
Path("latest.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print("Creator uploads:",len(all_uploads),"; possible story uploads:",len(story),"; errors:",errors)
