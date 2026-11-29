import { createContext, useMemo } from 'react';
import { buildArchive } from '../services/archiveService';
import ErrorState from '../components/common/ErrorState';
import { IS_DEV } from '../config/environment';

export const ArchiveContext = createContext(null);

export function ArchiveProvider({ children }) {
  const state = useMemo(() => {
    try {
      const archive = buildArchive();
      if (IS_DEV && (archive.warnings.length || archive.errors.length)) console.warn('[archive]', [...archive.errors, ...archive.warnings]);
      return { archive, error: null };
    } catch (error) {
      return { archive: null, error };
    }
  }, []);
  if (state.error) {
    return <div className="page"><ErrorState title="The archive data could not be loaded" message={state.error.message} /></div>;
  }
  return <ArchiveContext.Provider value={state.archive}>{children}</ArchiveContext.Provider>;
}
