import { createContext, useEffect, useMemo, useState } from 'react';
import { buildArchive } from '../services/archiveService';
import { cachedOverrides, loadOverrides } from '../services/adminService';
import { cachedLive, loadLive } from '../services/liveData';
import ErrorState from '../components/common/ErrorState';
import { IS_DEV } from '../config/environment';

export const ArchiveContext = createContext(null);

export function ArchiveProvider({ children }) {
  // The owner can add / edit / remove videos from inside the app. Start from the last copy this device saw, then refresh it.
  const [overrides, setOverrides] = useState(() => cachedOverrides());
  useEffect(() => {
    let alive = true;
    loadOverrides().then((o) => { if (alive && o) setOverrides(o); });
    const onChange = (e) => setOverrides(e.detail);
    window.addEventListener('ua:overrides', onChange);
    return () => { alive = false; window.removeEventListener('ua:overrides', onChange); };
  }, []);

  // The newest videos / summaries / arcs / wiki read from the repo, so a new upload shows without a new build of the site.
  const [live, setLive] = useState(() => cachedLive());
  useEffect(() => {
    let alive = true;
    let last = JSON.stringify(cachedLive());
    const refresh = () => loadLive().then((l) => {
      if (!alive || !l) return;
      const text = JSON.stringify(l);
      if (text !== last) { last = text; setLive(l); }
    });
    refresh();
    const timer = setInterval(() => { if (!document.hidden) refresh(); }, 5 * 60 * 1000);
    const onShow = () => { if (!document.hidden) refresh(); };
    document.addEventListener('visibilitychange', onShow);
    return () => { alive = false; clearInterval(timer); document.removeEventListener('visibilitychange', onShow); };
  }, []);

  const state = useMemo(() => {
    try {
      let archive;
      try { archive = buildArchive(overrides, live); } catch (e) { if (!live) throw e; archive = buildArchive(overrides); }   // a bad live copy never breaks the app
      if (IS_DEV && (archive.warnings.length || archive.errors.length)) console.warn('[archive]', [...archive.errors, ...archive.warnings]);
      return { archive, error: null };
    } catch (error) {
      return { archive: null, error };
    }
  }, [overrides, live]);
  if (state.error) {
    return <div className="page"><ErrorState title="The archive data could not be loaded" message={state.error.message} /></div>;
  }
  return <ArchiveContext.Provider value={state.archive}>{children}</ArchiveContext.Provider>;
}
