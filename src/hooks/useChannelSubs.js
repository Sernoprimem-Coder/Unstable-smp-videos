import { useCallback, useEffect, useRef, useState } from 'react';
import { getChannel } from '../services/commentsService';
import { APP_CONFIG } from '../app/AppConfig';
import '../styles/subs.css';

// Backup source: a GitHub Action (scripts/fetch-subs.py) saves the counts to public/subs.json, { "handle-in-lower-case": number }.
// Read straight from the repo (fresh within minutes, no redeploy); the copy shipped with the site is the last resort.
const RAW = `https://raw.githubusercontent.com/${APP_CONFIG.repo.owner}/${APP_CONFIG.repo.name}/main/public/subs.json`;
const LOCAL = `${import.meta.env.BASE_URL}subs.json`;
let repoCache = null;
function loadRepoSubs() {
  if (repoCache && Date.now() - repoCache.at < 60 * 1000) return repoCache.promise;
  const get = (url) => fetch(url, { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error('subs'); return r.json(); });
  const promise = get(`${RAW}?t=${Math.floor(Date.now() / 60000)}`).catch(() => get(LOCAL)).catch(() => ({}));
  repoCache = { at: Date.now(), promise };
  return promise;
}

export const SUBS_REFRESH_MS = 60 * 1000;
const STORE = 'ua-channel-subs';
const read = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };
const write = (key, subs) => { try { localStorage.setItem(STORE, JSON.stringify({ ...read(), [key]: subs })); } catch { /* storage unavailable */ } };

// Subscriber count of a channel. The last known number shows instantly, then it updates every minute and when you come back to the tab.
// null = unknown or hidden by the channel.
export default function useChannelSubs(id, handle) {
  const key = id || (handle || '').toLowerCase();
  const [subs, setSubs] = useState(() => (key ? read()[key] ?? null : null));
  const live = useRef(false);   // true once YouTube itself answered for this channel

  const refresh = useCallback((force = false) => getChannel({ id, handle }, force).then((c) => {
    if (!c) return;
    if (c.subs == null) return;
    live.current = true;
    setSubs(c.subs);
    write(key, c.subs);
  }).catch(() => {}).then(() => {
    // The live lookup gave nothing (blocked, hidden or the proxy cannot do channels): use the number saved in the repo.
    const h = (handle || '').replace(/^@/, '').toLowerCase();
    if (!h) return undefined;
    return loadRepoSubs().then((all) => { const n = Number(all?.[h]) || 0; if (n > 0 && !live.current) { setSubs(n); write(key, n); } });
  }), [key, id, handle]);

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
