import useViews from './useViews';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import useArchive from './useArchive';
import useFavorites from './useFavorites';
import useWatchHistory from './useWatchHistory';
import useLocalStorage from './useLocalStorage';
import { filterVideos } from '../utils/filterVideos';
import { sortVideos } from '../utils/sortVideos';
import { creatorName } from '../services/archiveService';
import { APP_CONFIG } from '../app/AppConfig';

const DEFAULTS = { q: '', creator: 'all', arc: 'all', watched: 'all', fav: '0', sort: 'newest' };

// Filters live in the URL (shareable); view mode is remembered in localStorage.
export default function useVideoFilters(sourceVideos, fixed = {}) {
  const archive = useArchive();
  const [params, setParams] = useSearchParams();
  const { favorites, isFavorite } = useFavorites();
  const { history, isWatched } = useWatchHistory();
  const [storedView, setStoredView] = useLocalStorage(APP_CONFIG.storageKeys.view, 'grid');

  const paramString = params.toString();
  const fixedKey = JSON.stringify(fixed);
  const filters = useMemo(
    () => ({ ...DEFAULTS, ...Object.fromEntries(new URLSearchParams(paramString)), ...fixed, view: new URLSearchParams(paramString).get('view') || storedView }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [paramString, fixedKey, storedView],
  );

  const views = useViews(filters.sort === 'views' ? archive.videos.map((v) => v.id) : []);

  const setFilter = useCallback((key, value) => {
    if (key === 'view') setStoredView(value);
    const next = new URLSearchParams(params);
    if (key === 'view' || value === DEFAULTS[key] || value === '') next.delete(key); else next.set(key, value);
    setParams(next, { replace: true });
  }, [params, setParams, setStoredView]);

  const reset = useCallback(() => setParams(new URLSearchParams(), { replace: true }), [setParams]);

  const filtered = useMemo(() => {
    const name = (id) => creatorName(archive, id);
    const list = filterVideos(sourceVideos, filters, { isFavorite, isWatched, creatorName: name });
    return sortVideos(list, filters.sort, name, views);
    // favorites/history are dependencies because isFavorite/isWatched read them
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceVideos, filters, favorites, history, archive, views]);

  const isFiltered = ['q', 'creator', 'arc', 'watched', 'fav'].some((k) => !fixed[k] && filters[k] !== DEFAULTS[k]);
  return { filters, setFilter, reset, filtered, isFiltered };
}
