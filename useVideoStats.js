import { useCallback, useEffect, useState } from 'react';
import { getStats } from '../services/commentsService';

export const REFRESH_MS = 60 * 1000;
const STORE = 'ua-video-stats';

const read = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };
const write = (id, stats) => {
  try {
    const all = read(); delete all[id]; all[id] = stats;
    localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(Object.entries(all).slice(-60))));
  } catch { /* storage unavailable */ }
};

// Live views and comment count. The last known numbers show instantly, then refresh every minute and when you come back to the tab.
export default function useVideoStats(videoId) {
  const [state, setState] = useState(() => ({ id: videoId, ...read()[videoId] }));
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async (force = false) => {
    setBusy(true);
    try {
      const { views, total } = await getStats(videoId, force);
      setState({ id: videoId, views, total });
      write(videoId, { views, total });
    } catch { /* keep the last numbers */ }
    setBusy(false);
  }, [videoId]);

  useEffect(() => {
    setState({ id: videoId, ...read()[videoId] });
    refresh();
    const tick = () => { if (!document.hidden) refresh(); };
    const timer = setInterval(tick, REFRESH_MS);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [videoId, refresh]);

  const current = state.id === videoId ? state : {};
  return { views: current.views, total: current.total, busy, refresh };
}
