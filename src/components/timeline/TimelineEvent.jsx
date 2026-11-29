import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import useArchive from '../../hooks/useArchive';
import { formatDate } from '../../utils/formatDate';
import { ROUTES } from '../../config/routes';

export default function TimelineEvent({ event }) {
  const archive = useArchive();
  const videos = (event.videoIds || []).map((id) => archive.index.videos[id]).filter(Boolean);
  const arcs = (event.arcIds || []).map((id) => archive.index.arcs[id]).filter(Boolean);
  return (
    <li className="timeline-event">
      <div className="row"><span className="muted small">{formatDate(event.date)}</span>{event.category && <Badge variant="gold">{event.category}</Badge>}</div>
      <h3>{event.title}</h3>
      {event.description && <p className="secondary small">{event.description}</p>}
      <div className="tag-list" style={{ marginTop: 6 }}>
        {arcs.map((a) => <Link key={a.id} to={ROUTES.arc(a.id)} className="badge">{a.title}</Link>)}
        {videos.map((v) => <Link key={v.id} to={ROUTES.video(v.id)} className="badge badge-gold">{v.title}</Link>)}
      </div>
    </li>
  );
}
