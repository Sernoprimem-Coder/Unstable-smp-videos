import { matchesQuery } from './normalizeSearch';

export function filterVideos(videos, filters, ctx) {
  const { isFavorite, isWatched, creatorName } = ctx;
  return videos.filter((v) => {
    if (filters.creator && filters.creator !== 'all' && v.creatorId !== filters.creator) return false;
    if (filters.arc && filters.arc !== 'all' && !(v.arcIds || []).includes(filters.arc)) return false;
    if (filters.watched === 'watched' && !isWatched(v.id)) return false;
    if (filters.watched === 'unwatched' && isWatched(v.id)) return false;
    if (filters.fav === '1' && !isFavorite(v.id)) return false;
    if (filters.q && !matchesQuery([v.legacyId, v.title, v.description, creatorName(v.creatorId), ...(v.tags || [])], filters.q)) return false;
    return true;
  });
}
