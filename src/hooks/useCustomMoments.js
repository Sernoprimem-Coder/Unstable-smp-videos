import { useCallback, useSyncExternalStore } from 'react';
import { APP_CONFIG } from '../app/AppConfig';

// Events you add yourself to a video: { [videoId]: [{ id, name, time }] }, saved in this browser.
const KEY = APP_CONFIG.storageKeys.customMoments;
const listeners = new Set();
let cache = null;
const read = () => {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { cache = {}; }
  return cache;
};
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const commit = (next) => {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
  listeners.forEach((fn) => fn());
};
const EMPTY = {};

export default function useCustomMoments(videoId) {
  const all = useSyncExternalStore(subscribe, read, () => EMPTY);
  const list = all[videoId] || [];
  const add = useCallback((name, time) => {
    const cur = read();
    commit({ ...cur, [videoId]: [...(cur[videoId] || []), { id: `c${Date.now().toString(36)}`, name, time }] });
  }, [videoId]);
  const update = useCallback((id, patch) => {
    const cur = read();
    commit({ ...cur, [videoId]: (cur[videoId] || []).map((e) => (e.id === id ? { ...e, ...patch } : e)) });
  }, [videoId]);
  const remove = useCallback((id) => {
    const cur = read();
    const rest = (cur[videoId] || []).filter((e) => e.id !== id);
    const next = { ...cur }; if (rest.length) next[videoId] = rest; else delete next[videoId];
    commit(next);
  }, [videoId]);
  return { list, add, update, remove };
}
