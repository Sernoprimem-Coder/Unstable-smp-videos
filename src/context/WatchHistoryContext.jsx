import { createContext, useCallback, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { trackSession } from '../utils/session';
import { APP_CONFIG } from '../app/AppConfig';

export const WatchHistoryContext = createContext(null);

// history shape: { [videoId]: { watched, progress, duration, updatedAt } }
export function WatchHistoryProvider({ children }) {
  const [history, setHistory] = useLocalStorage(APP_CONFIG.storageKeys.history, {});

  const markWatched = useCallback((id, watched = true) => {
    setHistory((h) => ({ ...h, [id]: { ...h[id], watched, progress: watched ? 0 : h[id]?.progress || 0, updatedAt: new Date().toISOString() } }));
  }, [setHistory]);

  const saveProgress = useCallback((id, progress, duration) => {
    trackSession();
    setHistory((h) => {
      const done = duration > 0 && progress / duration >= 0.9;
      return { ...h, [id]: { ...h[id], watched: h[id]?.watched || done, progress: done ? 0 : Math.floor(progress), duration: Math.floor(duration), updatedAt: new Date().toISOString() } };
    });
  }, [setHistory]);

  const removeEntry = useCallback((id) => setHistory((h) => { const n = { ...h }; delete n[id]; return n; }), [setHistory]);
  const clearHistory = useCallback(() => setHistory({}), [setHistory]);

  const value = useMemo(() => ({
    history, markWatched, saveProgress, removeEntry, clearHistory,
    getEntry: (id) => history[id],
    isWatched: (id) => !!history[id]?.watched,
    getProgressPercent: (id) => { const e = history[id]; return e?.duration ? Math.min(100, (e.progress / e.duration) * 100) : 0; },
    inProgressIds: Object.entries(history).filter(([, e]) => !e.watched && e.progress > 10).sort((a, b) => String(b[1].updatedAt).localeCompare(String(a[1].updatedAt))).map(([id]) => id),
    historyIds: Object.entries(history).sort((a, b) => String(b[1].updatedAt).localeCompare(String(a[1].updatedAt))).map(([id]) => id),
  }), [history, markWatched, saveProgress, removeEntry, clearHistory]);

  return <WatchHistoryContext.Provider value={value}>{children}</WatchHistoryContext.Provider>;
}
