import { useMemo } from 'react';
import VideoCard from '../videos/VideoCard';
import useArchive from '../../hooks/useArchive';
import useWatchHistory from '../../hooks/useWatchHistory';
import useT from '../../hooks/useT';
import T from '../common/T';

const epNum = (v, fallback) => (v.legacyId ? parseInt(v.legacyId.slice(1), 10) : fallback);
const AHEAD = 12; // never suggest far past what you have watched, to avoid spoilers

// Suggests unwatched videos that share the characters you have watched most (rarer characters count more),
// plus the next unwatched episode of arcs you have started.
export default function WatchNext() {
  const archive = useArchive();
  const { isWatched } = useWatchHistory();
  const t = useT();
  const picks = useMemo(() => {
    const vids = [...archive.videos].sort((a, b) => String(a.uploadDate).localeCompare(String(b.uploadDate)));
    const pos = new Map(vids.map((v, i) => [v.id, epNum(v, 1000 + i)]));
    const chars = new Map(archive.summaries.map((s) => [s.videoId, s.characterIds || []]));
    const watched = vids.filter((v) => isWatched(v.id));
    if (!watched.length) return [];
    const df = {}; chars.forEach((ids) => ids.forEach((c) => { df[c] = (df[c] || 0) + 1; }));
    const w = {}; watched.forEach((v) => (chars.get(v.id) || []).forEach((c) => { w[c] = (w[c] || 0) + 1; }));
    const idf = (c) => Math.log(vids.length / (1 + (df[c] || 0)));
    const furthest = Math.max(...watched.map((v) => pos.get(v.id)));
    const startedArcs = new Set(watched.flatMap((v) => v.arcIds || []));
    const nextInArc = new Map();
    startedArcs.forEach((a) => {
      const first = vids.filter((v) => (v.arcIds || []).includes(a) && !isWatched(v.id)).sort((x, y) => pos.get(x.id) - pos.get(y.id))[0];
      if (first) nextInArc.set(first.id, a);
    });
    return vids.filter((v) => !isWatched(v.id) && pos.get(v.id) <= furthest + AHEAD).map((v) => {
      const shared = (chars.get(v.id) || []).filter((c) => w[c]).sort((a, b) => w[b] * idf(b) - w[a] * idf(a));
      const score = shared.reduce((s, c) => s + w[c] * idf(c), 0) + (nextInArc.has(v.id) ? 4 : 0);
      return { v, score, shared, arc: nextInArc.get(v.id) };
    }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 4);
  }, [archive, isWatched]);
  if (!picks.length) return null;
  return (
    <section className="section">
      <div className="section-head"><h2><T>What to watch next</T></h2></div>
      <div className="video-grid">
        {picks.map(({ v, shared, arc }) => (
          <div key={v.id} className="stack">
            <VideoCard video={v} />
            <p className="muted small">{shared.length ? `${t('Shares')}: ${shared.slice(0, 2).map((c) => archive.index.characters[c]?.name || c).join(', ')}` : `${t('Next in')} ${archive.index.arcs[arc]?.title || ''}`}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
