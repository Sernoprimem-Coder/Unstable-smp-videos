import { Link } from 'react-router-dom';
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
  const count = getVideosForArc(archive, arc.id).length;
  return (
    <Link to={ROUTES.arc(arc.id)} className="card card-link arc-card">
      <div className="stack">
      <h3>{arc.title}</h3>
      {arc.description && <p className="secondary small">{arc.description}</p>}
      <div className="row"><Badge variant="gold"><Count n={count} word="video" /></Badge><NewBadge seenKey={`arc:${arc.id}`} videos={getVideosForArc(archive, arc.id)} />{arc.startDate && <span className="muted small">{formatDate(arc.startDate)}{arc.endDate ? <> – {formatDate(arc.endDate)}</> : ''}</span>}</div>
      </div>
      <ArcThumbs videos={getVideosForArc(archive, arc.id)} />
    </Link>
  );
}
