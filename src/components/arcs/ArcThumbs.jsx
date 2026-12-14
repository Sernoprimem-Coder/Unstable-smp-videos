import Thumbnail from '../common/Thumbnail';

// Always 4 thumbnails (fewer only when the arc has fewer videos): one from each creator first, then filled with the arc's other videos.
export default function ArcThumbs({ videos }) {
  const sorted = [...videos].sort((a, b) => String(a.uploadDate).localeCompare(String(b.uploadDate)));
  const perCreator = [...new Map([...sorted].reverse().map((v) => [v.creatorId, v])).values()];
  const firstOfEach = new Set(perCreator.length > 1 ? perCreator : []);
  const picks = [...firstOfEach, ...sorted.filter((v) => !firstOfEach.has(v))].slice(0, 4);
  if (!picks.length) return null;
  return <div className={`arc-thumbs n${picks.length}`} aria-hidden="true">{picks.map((v) => <Thumbnail key={v.id} video={v} />)}</div>;
}
