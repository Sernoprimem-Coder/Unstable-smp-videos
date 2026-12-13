import { useEffect, useState } from 'react';
import { getDurations } from '../services/commentsService';
import { parseDuration } from '../utils/formatDuration';

// The length of a video in seconds. Normally it comes from the archive; when the archive has none (a video added by the
// backup route), it is looked up from YouTube, many videos in ONE request, and remembered on this device.
const STORE = 'ua:durations';
const read = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };
let known = read();
const waiting = new Map();
let timer = null;

function flush() {
  timer = null;
  const ids = [...waiting.keys()].slice(0, 50);
  const callbacks = ids.map((id) => [id, waiting.get(id)]);
  ids.forEach((id) => waiting.delete(id));
  getDurations(ids).then((found) => {
    known = { ...known, ...found };
    try { localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(Object.entries(known).slice(-300)))); } catch { /* storage full or blocked */ }
    callbacks.forEach(([id, list]) => list.forEach((cb) => cb(found[id] || 0)));
  }).catch(() => {});
  if (waiting.size) timer = setTimeout(flush, 60);
}
function ask(id, cb) {
  (waiting.get(id) || waiting.set(id, []).get(id)).push(cb);
  if (!timer) timer = setTimeout(flush, 60);
}

export default function useDuration(video) {
  const own = parseDuration(video.duration);
  const [sec, setSec] = useState(own || known[video.id] || 0);
  useEffect(() => {
    if (own) { setSec(own); return; }
    setSec(known[video.id] || 0);
    if (!known[video.id]) ask(video.id, setSec);
  }, [video.id, own]);
  return own || sec;
}
