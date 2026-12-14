import { parseDuration } from './formatDuration';

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'views', label: 'Most viewed' },
  { value: 'title', label: 'Title A-Z' },
  { value: 'creator', label: 'Creator' },
  { value: 'longest', label: 'Longest' },
  { value: 'shortest', label: 'Shortest' },
];

export function sortVideos(videos, key = 'newest', creatorName = (id) => id, views = {}) {
  const list = [...videos];
  const byDate = (a, b) => String(b.uploadDate).localeCompare(String(a.uploadDate));
  switch (key) {
    case 'oldest': return list.sort((a, b) => -byDate(a, b));
    case 'views': return list.sort((a, b) => (views[b.id] || 0) - (views[a.id] || 0) || byDate(a, b));
    case 'title': return list.sort((a, b) => a.title.localeCompare(b.title));
    case 'creator': return list.sort((a, b) => creatorName(a.creatorId).localeCompare(creatorName(b.creatorId)) || byDate(a, b));
    case 'longest': return list.sort((a, b) => parseDuration(b.duration) - parseDuration(a.duration));
    case 'shortest': return list.sort((a, b) => parseDuration(a.duration) - parseDuration(b.duration));
    default: return list.sort(byDate);
  }
}
