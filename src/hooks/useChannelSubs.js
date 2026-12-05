import { useCallback, useEffect, useState } from 'react';
import { getChannel } from '../services/commentsService';

export const SUBS_REFRESH_MS = 60 * 1000;
const STORE = 'ua-channel-subs';
const read = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };
const write = (key, subs) => { try { localStorage.setItem(STORE, JSON.stringify({ ...read(), [key]: subs })); } catch { /* storage unavailable */ } };

// Subscriber count of a channel. The last known number shows instantly, then it updates every minute and when you come back to the tab.
// null = unknown or hidden by the channel.
export default function useChannelSubs(id, handle) {
  const key = id || (handle || '').toLowerCase();
  const [subs, setSubs] = useState(() => (key ? read()[key] ?? null : null));

  const refresh = useCallback((force = false) => getChannel({ id, handle }, force).then((c) => {
    if (!c) return;
    setSubs(c.subs);
    if (c.subs != null) write(key, c.subs);
  }).catch(() => {}), [key, id, handle]);

  useEffect(() => {
    if (!key) { setSubs(null); return undefined; }
    setSubs(read()[key] ?? null);
    refresh();
    const tick = () => { if (!document.hidden) refresh(); };
    const timer = setInterval(tick, SUBS_REFRESH_MS);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [key, refresh]);
  return subs;
}
