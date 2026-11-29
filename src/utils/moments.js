import momentsRaw from '../data/moments.json';
import momentTimes from '../data/momentTimes.json';

export const TIER_LABEL = { key: 'Key', notable: 'Notable', minor: 'Minor' };
const TIER_RANK = { key: 0, notable: 1, minor: 2 };

// Story events from unstable-atlas/timeline (Unstable Universe Wiki, CC BY-SA 3.0), joined to your videos by episode number.
export function buildMoments(archive) {
  const byLegacy = {};
  archive.videos.forEach((v) => { if (v.legacyId) byLegacy[v.legacyId] = v; });
  return [...momentsRaw].sort((a, b) => a.day - b.day || a.num - b.num).map((m) => {
    const videos = m.episodes.map((e) => byLegacy[e]).filter(Boolean);
    const byCreator = {};
    videos.forEach((v) => { (byCreator[v.creatorId] = byCreator[v.creatorId] || []).push(v); });
    return { ...m, videos, byCreator, viewpoints: Object.keys(byCreator).length };
  });
}
export const momentsForVideo = (moments, video) => (video.legacyId ? moments.filter((m) => m.episodes.includes(video.legacyId)) : []);
export const momentsForKeywords = (moments, keywords, limit = 5) => {
  const ks = keywords.map((k) => k.toLowerCase());
  return moments.filter((m) => { const t = `${m.title} ${m.description}`.toLowerCase(); return ks.some((k) => t.includes(k)); })
    .sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier] || a.day - b.day).slice(0, limit);
};


// Where a moment happens inside a video, from data/momentTimes.json: { "m048": { "E048": "3:23-3:44" } } (keyed by moment id, then the video's episode id).
const toSeconds = (str) => String(str).trim().split(':').reduce((acc, n) => acc * 60 + (parseInt(n, 10) || 0), 0);
export const momentTimeKey = (moment, video) => `${moment.id}|${video?.legacyId}`;
export function momentRange(moment, video, saved = {}) {
  const raw = video?.legacyId && (saved[momentTimeKey(moment, video)] || momentTimes[moment.id]?.[video.legacyId]);
  if (!raw) return null;
  const [a, b] = String(raw).split(/\s*[-–]\s*/);
  if (!a) return null;
  return { label: b ? `${a} – ${b}` : a, start: toSeconds(a) };
}
