import VideoGrid from '../videos/VideoGrid';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';
import useArchive from '../../hooks/useArchive';
import { ROUTES } from '../../config/routes';

import useT from '../../hooks/useT';

export default function RecentUploads() {
  const t = useT();
  const { videos } = useArchive();
  return (
    <section className="section">
      <div className="section-head"><h2>{t('Latest uploads')}</h2><Button variant="ghost" size="sm" to={ROUTES.videos}>{t('View all')}</Button></div>
      {videos.length ? <VideoGrid videos={videos.slice(0, 8)} pageSize={8} /> : <EmptyState title="No videos yet" message="Add records to src/data/videos.json or run the Update videos workflow." />}
    </section>
  );
}
