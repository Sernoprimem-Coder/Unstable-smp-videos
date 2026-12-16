import { Link } from 'react-router-dom';
import '../../styles/arc-cards.css';
import ArcThumbs from './ArcThumbs';
import Badge from '../common/Badge';
import useArchive from '../../hooks/useArchive';
import { getVideosForArc } from '../../services/archiveService';
import { formatDate } from '../../utils/formatDate';
import { ROUTES } from '../../config/routes';
import Count from '../common/Count';
import NewBadge from '../common/NewBadge';

export default function ArcCard({ arc }) {
  const archive = useArchive();
  const videos = getVideosForArc(archive, arc.id);
  // The title font shrinks to fit its longest word, so long words never break in the middle.
  const longest = Math.max(4, ...String(arc.title || '').split(/\s+/).map((w) => w.length));
  const from = arc.startDate ? formatDate(arc.startDate) : '';
  const to = arc.endDate ? formatDate(arc.endDate) : '';
  return (
    <Link to={ROUTES.arc(arc.id)} className="card card-link arc-card">
      <div className="arc-body" style={{ '--len': longest }}>
        <h3 className="arc-title">{arc.title}</h3>
        {arc.description && <p className="arc-desc">{arc.description}</p>}
        <div className="arc-meta">
          <Badge variant="gold"><Count n={videos.length} word="video" /></Badge>
          <NewBadge seenKey={`arc:${arc.id}`} videos={videos} />
        </div>
        {from && <span className="arc-dates"><span>{from}</span>{to && to !== from && <> <span aria-hidden="true">–</span> <span>{to}</span></>}</span>}
      </div>
      <ArcThumbs videos={videos} />
    </Link>
  );
}
