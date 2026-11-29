import { parseDuration } from './formatDuration';
import { getVideosForArc } from '../services/archiveService';

// Everything on the Stats page is derived from data already stored on this device:
// history = { [videoId]: { watched, progress, duration, updatedAt } }
export function computeWatchStats(archive, history = {}) {
  const known = archive.videos.map((v) => parseDuration(v.duration)).filter((n) => n > 0);
  const average = known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length) : 20 * 60;
  let estimatedCount = 0;

  // Seconds this video contributes: full length if watched, saved progress if only started.
  // Length order: length saved by the player -> length in videos.json -> archive average (estimate).
  const secondsFor = (video) => {
    const entry = history[video.id];
    if (!entry) return 0;
    if (!entry.watched) return Math.max(0, Number(entry.progress) || 0);
    const length = (entry.duration > 0 && entry.duration) || parseDuration(video.duration);
    if (length > 0) return length;
    estimatedCount += 1;
    return average;
  };

  const perVideo = archive.videos.map((v) => ({ video: v, seconds: secondsFor(v), watched: !!history[v.id]?.watched }));
  const totalSeconds = perVideo.reduce((sum, p) => sum + p.seconds, 0);
  const watchedCount = perVideo.filter((p) => p.watched).length;

  const creators = archive.creators.map((creator) => {
    const mine = perVideo.filter((p) => p.video.creatorId === creator.id);
    return {
      creator,
      total: mine.length,
      watched: mine.filter((p) => p.watched).length,
      seconds: mine.reduce((sum, p) => sum + p.seconds, 0),
    };
  }).sort((a, b) => b.seconds - a.seconds || b.watched - a.watched);
  const favorite = creators[0] && (creators[0].seconds > 0 || creators[0].watched > 0) ? creators[0] : null;

  const arcs = archive.arcs.map((arc) => {
    const list = getVideosForArc(archive, arc.id);
    const watched = list.filter((v) => history[v.id]?.watched).length;
    return { arc, total: list.length, watched, finished: list.length > 0 && watched === list.length };
  }).filter((a) => a.total > 0)
    // in progress first (closest to done on top), then finished, then not started
    .sort((a, b) => {
      const rank = (x) => (x.finished ? 1 : x.watched > 0 ? 0 : 2);
      return rank(a) - rank(b) || (b.watched / b.total) - (a.watched / a.total) || a.arc.title.localeCompare(b.arc.title);
    });

  return {
    totalSeconds, watchedCount, totalVideos: archive.videos.length,
    estimatedCount, creators, favorite,
    arcs, arcsFinished: arcs.filter((a) => a.finished).length,
  };
}

// 5400 -> { value: '1.5', unit: 'h' }   1500 -> { value: '25', unit: 'min' }
export function splitHours(seconds) {
  if (seconds < 3600) return { value: String(Math.round(seconds / 60)), unit: 'min' };
  const h = seconds / 3600;
  return { value: (h >= 100 ? Math.round(h) : Math.round(h * 10) / 10).toString(), unit: 'h' };
}
