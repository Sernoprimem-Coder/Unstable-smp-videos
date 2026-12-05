import { useEffect, useState } from 'react';
import VideoCard from './VideoCard';
import useArchive from '../../hooks/useArchive';
import useT from '../../hooks/useT';
import { loadSeen, markVisited, newFor } from '../../utils/newVideos';

// On a creator or arc page: the uploads that are new since you last opened it. Opening the page clears its badge.
export default function NewSince({ seenKey, videos }) {
  const t = useT();
  const all = useArchive().videos;
  const [ids] = useState(() => new Set(newFor(loadSeen(all), seenKey, videos).map((v) => v.id)));
  useEffect(() => { markVisited(seenKey); }, [seenKey]);
  const list = videos.filter((v) => ids.has(v.id));
  if (!list.length) return null;
  return (
    <section className="section">
      <div className="section-head"><h2>{t('New since your last visit')}</h2></div>
      <div className="card-grid">{list.map((v) => <VideoCard key={v.id} video={v} />)}</div>
    </section>
  );
}
