// Remembers the longest non-stop watching session on this device. Called while a video is playing.
const KEY = 'ua:session';
export const readSession = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

export function trackSession() {
  const s = readSession();
  const now = Date.now();
  const year = new Date().getFullYear();
  const old = s.year === year ? s : { year };
  const gap = now - (old.last || 0);
  const current = gap < 90000 ? (old.current || 0) + gap / 1000 : 0;
  try { localStorage.setItem(KEY, JSON.stringify({ year, last: now, current, longest: Math.max(old.longest || 0, current) })); } catch { /* no storage */ }
}
