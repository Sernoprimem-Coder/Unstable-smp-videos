import VideoCard from '../videos/VideoCard';
import useArchive from '../../hooks/useArchive';
import useWatchHistory from '../../hooks/useWatchHistory';

import useT from '../../hooks/useT';

export default function ContinueWatching() {
  const t = useT();
  const archive = useArchive();
  const { inProgressIds } = useWatchHistory();
  const videos = inProgressIds.map((id) => archive.index.videos[id]).filter(Boolean).slice(0, 4);
  if (!videos.length) return null;
  return (
    <section className="section">
      <div className="section-head"><h2>{t('Continue watching')}</h2></div>
      <div className="video-grid">{videos.map((v) => <VideoCard key={v.id} video={v} />)}</div>
    </section>
  );
}
