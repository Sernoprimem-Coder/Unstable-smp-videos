import { APP_CONFIG } from '../app/AppConfig';

// "New since your last visit", remembered on this device only.
// base: videos that were already there the first time. found: later uploads and when this device first saw them.
// visited: when each creator / arc page was last opened.
const KEY = APP_CONFIG.storageKeys.seen;
const GRACE = 2 * 24 * 60 * 60 * 1000; // old videos added to the archive later are not "new"

export function updateSeen(state, videos, now) {
  if (!Array.isArray(state?.base)) return { since: now, base: videos.map((v) => v.id), found: {}, visited: {} };
  const base = new Set(state.base);
  const fresh = videos.filter((v) => !base.has(v.id) && !state.found[v.id] && Date.parse(v.uploadDate) >= state.since - GRACE);
  if (!fresh.length) return state;
  return { ...state, found: { ...state.found, ...Object.fromEntries(fresh.map((v) => [v.id, now])) } };
}
export const newFor = (state, key, videos) => videos.filter((v) => state.found[v.id] > (state.visited[key] || 0));

const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const write = (state) => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ } };

export function loadSeen(videos) {
  const before = read();
  const after = updateSeen(before, videos, Date.now());
  if (after !== before) write(after);
  return after;
}
export function markVisited(key) {
  const state = read();
  if (state?.visited) write({ ...state, visited: { ...state.visited, [key]: Date.now() } });
}
