import Thumbnail from '../common/Thumbnail';

const byDate = (a, b) => String(a.uploadDate).localeCompare(String(b.uploadDate)) || String(a.id).localeCompare(String(b.id));

// "Every video" look: a tile for each video of the arc (oldest first).
// "Cover" and "Side" looks: up to 4 pictures, one from each creator first, then filled with the arc's other videos.
// The grid shape follows the number of tiles and an unfinished last row is stretched, so there are no holes.
export default function ArcThumbs({ videos, cover = false }) {
  const sorted = [...videos].sort(byDate);
  let picks = sorted;
  if (cover) {
    const perCreator = [...new Map([...sorted].reverse().map((v) => [v.creatorId, v])).values()];
    const firstOfEach = new Set(perCreator.length > 1 ? perCreator : []);
    picks = [...firstOfEach, ...sorted.filter((v) => !firstOfEach.has(v))].slice(0, 4);
  }
  const n = picks.length;
  if (!n) return null;
  const cols = n === 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : n <= 16 ? 4 : 5;
  const rows = Math.ceil(n / cols);
  const rem = n % cols;
  return (
    <div className="arc-thumbs" style={{ '--cols': cols, '--rows': rows }} aria-hidden="true">
      {picks.map((v, i) => (
        <span key={v.id} className="arc-tile" title={v.title} style={i === n - 1 && rem ? { gridColumn: `span ${cols - rem + 1}` } : undefined}>
          <Thumbnail video={v} small={n > 1} />
        </span>
      ))}
    </div>
  );
}
