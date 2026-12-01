import { createContext, useEffect, useMemo, useState } from 'react';
import { buildArchive } from '../services/archiveService';
import { cachedOverrides, loadOverrides } from '../services/adminService';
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

  const state = useMemo(() => {
    try {
      const archive = buildArchive(overrides);
      if (IS_DEV && (archive.warnings.length || archive.errors.length)) console.warn('[archive]', [...archive.errors, ...archive.warnings]);
      return { archive, error: null };
    } catch (error) {
      return { archive: null, error };
    }
  }, [overrides]);
  if (state.error) {
    return <div className="page"><ErrorState title="The archive data could not be loaded" message={state.error.message} /></div>;
  }
  return <ArchiveContext.Provider value={state.archive}>{children}</ArchiveContext.Provider>;
}
