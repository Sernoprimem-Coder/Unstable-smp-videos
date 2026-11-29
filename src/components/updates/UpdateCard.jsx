import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import useArchive from '../../hooks/useArchive';
import { formatDate } from '../../utils/formatDate';
import { ROUTES } from '../../config/routes';

export default function UpdateCard({ update }) {
  const archive = useArchive();
  const videos = (update.videoIds || []).map((id) => archive.index.videos[id]).filter(Boolean).slice(0, 5);
  return (
    <div className="card update-card">
      <div className="row"><Badge variant="gold">{update.type}</Badge><span className="muted small">{formatDate(update.date)}</span></div>
      <h3>{update.title}</h3>
      {update.description && <p className="secondary small">{update.description}</p>}
      {videos.length > 0 && <ul className="list-plain">{videos.map((v) => <li key={v.id}><Link className="link" to={ROUTES.video(v.id)}>{v.title}</Link></li>)}</ul>}
    </div>
  );
}
