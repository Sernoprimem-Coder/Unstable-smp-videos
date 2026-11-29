import { useCallback, useSyncExternalStore } from 'react';
import { APP_CONFIG } from '../app/AppConfig';

// Times typed in the app (saved in this browser), on top of data/momentTimes.json. Keys look like "m048|E051".
// One shared store, so every list on the page updates together.
const KEY = APP_CONFIG.storageKeys.momentTimes;
const listeners = new Set();
let cache = null;
const read = () => {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { cache = {}; }
  return cache;
};
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export default function useMomentTimes() {
  const saved = useSyncExternalStore(subscribe, read, () => ({}));
  const setTime = useCallback((key, value) => {
    const next = { ...read() };
    if (value) next[key] = value; else delete next[key];
    cache = next;
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
    listeners.forEach((fn) => fn());
  }, []);
  return { saved, setTime };
}
