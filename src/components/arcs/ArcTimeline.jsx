import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import useWatchHistory from '../../hooks/useWatchHistory';
import Thumbnail from '../common/Thumbnail';
import Badge from '../common/Badge';
import CreatorBadge from '../creators/CreatorBadge';
import useArchive from '../../hooks/useArchive';
import { formatDate } from '../../utils/formatDate';
import { ROUTES } from '../../config/routes';
import T from '../common/T';

// Chronological video list for an arc.
export default function ArcTimeline({ videos }) {
  const archive = useArchive();
  const { isWatched } = useWatchHistory();
  return (
    <ol className="timeline">
      {videos.map((v) => (
        <li key={v.id} className="timeline-event">
          <div className="tl-row">
          <Link to={ROUTES.video(v.id)} className="thumb tl-thumb" aria-label={v.title}><Thumbnail video={v} /></Link>
          <div className="tl-body">
          <div className="muted small">{formatDate(v.uploadDate)}</div>
          <Link to={ROUTES.video(v.id)} className="link spoiler-item">{v.title}</Link>
          <div className="tag-list">
          <CreatorBadge creatorId={v.creatorId} />{isWatched(v.id) && <Badge variant="success"><Check size={12} aria-hidden="true" /><T>Watched</T></Badge>}
          </div>
          </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
