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
  const look = archive.site?.arcStyle || 'grid';
  const cover = look === 'cover';   // chosen by the owner in Owner tools > Overview
  const videos = getVideosForArc(archive, arc.id);
  const title = String(arc.title || '');
  // The title font is sized so it never breaks inside a word.
  const longest = Math.max(4, ...title.split(/\s+/).map((w) => w.length));
  const from = arc.startDate ? formatDate(arc.startDate) : '';
  const to = arc.endDate ? formatDate(arc.endDate) : '';
  return (
    <Link to={ROUTES.arc(arc.id)} className={`card card-link arc-card is-${look}${look === 'side' && videos.length === 1 ? ' is-one' : ''}`}>
      <div className="arc-body" style={{ '--len': Math.max(title.length, 6), '--word': longest }}>
        <h3 className="arc-title">{title}</h3>
        {cover && arc.description && <p className="arc-desc">{arc.description}</p>}
        <div className="arc-meta">
          <Badge variant="gold"><Count n={videos.length} word="video" /></Badge>
          <NewBadge seenKey={`arc:${arc.id}`} videos={videos} />
          {from && <span className="arc-dates"><span>{from}</span>{to && to !== from && <> <span aria-hidden="true">–</span> <span>{to}</span></>}</span>}
        </div>
      </div>
      <ArcThumbs videos={videos} cover={look !== 'grid'} />
    </Link>
  );
}
