import { useEffect, useState } from 'react';
import { getPublished } from '../services/commentsService';

// When a video was really published (the app only stores its date). Looked up from YouTube, many videos in ONE request,
// and remembered on this device, so the time shows instantly next time.
const STORE = 'ua:published';
const read = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };
let known = read();
const waiting = new Map();   // id -> callbacks
let timer = null;

function flush() {
  timer = null;
  const ids = [...waiting.keys()].slice(0, 50);
  const callbacks = ids.map((id) => [id, waiting.get(id)]);
  ids.forEach((id) => waiting.delete(id));
  getPublished(ids).then((found) => {
    known = { ...known, ...found };
    try { localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(Object.entries(known).slice(-300)))); } catch { /* storage full or blocked */ }
    callbacks.forEach(([id, list]) => list.forEach((cb) => cb(found[id] || 0)));
  }).catch(() => {});
  if (waiting.size) timer = setTimeout(flush, 60);
}
function ask(id, cb) {
  (waiting.get(id) || waiting.set(id, []).get(id)).push(cb);
  if (!timer) timer = setTimeout(flush, 60);   // everything asked in the next moment goes in one request
}

export default function usePublishedAt(video, enabled = true) {
  const [at, setAt] = useState(known[video.id] || 0);
  useEffect(() => {
    setAt(known[video.id] || 0);
    if (!enabled || known[video.id]) return;
    ask(video.id, setAt);
  }, [video.id, enabled]);
  return at;
}

// Re-renders every minute, so "3 minutes ago" keeps counting.
export function useMinute() {
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 60000); return () => clearInterval(id); }, []);
}
