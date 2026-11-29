import { daysBetween } from '../utils/formatDate';

export function getVideoSummary(archive, video) {
  if (video.summaryId && archive.index.summaries[video.summaryId]) return archive.index.summaries[video.summaryId];
  return archive.summaries.find((s) => s.videoId === video.id) || null;
}
export function getRelatedVideos(archive, video, limit = 8) {
  const arcs = new Set(video.arcIds || []);
  const tags = new Set(video.tags || []);
  return archive.videos
    .filter((v) => v.id !== video.id)
    .map((v) => ({
      v,
      score: (v.arcIds || []).filter((a) => arcs.has(a)).length * 3 + (v.tags || []).filter((t) => tags.has(t)).length + (v.creatorId === video.creatorId ? 0.5 : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || String(b.v.uploadDate).localeCompare(String(a.v.uploadDate)))
    .slice(0, limit)
    .map((x) => x.v);
}
// Other creators' videos in the same arc, closest upload date first.
export function getOtherPerspectives(archive, video, limit = 6) {
  const arcs = new Set(video.arcIds || []);
  return archive.videos
    .filter((v) => v.creatorId !== video.creatorId && (v.arcIds || []).some((a) => arcs.has(a)))
    .sort((a, b) => daysBetween(a.uploadDate, video.uploadDate) - daysBetween(b.uploadDate, video.uploadDate))
    .slice(0, limit);
}
export function getNextVideos(archive, video, limit = 4) {
  const arcId = (video.arcIds || [])[0];
  if (!arcId) return [];
  const list = archive.videos.filter((v) => (v.arcIds || []).includes(arcId) && v.creatorId === video.creatorId)
    .sort((a, b) => String(a.uploadDate).localeCompare(String(b.uploadDate)));
  const i = list.findIndex((v) => v.id === video.id);
  return list.slice(i + 1, i + 1 + limit);
}
