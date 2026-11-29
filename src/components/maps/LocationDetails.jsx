import { Link } from 'react-router-dom';
import useArchive from '../../hooks/useArchive';
import { getVideosForLocation } from '../../services/archiveService';
import { ROUTES } from '../../config/routes';

export default function LocationDetails({ location }) {
  const archive = useArchive();
  const arcs = (location.arcIds || []).map((id) => archive.index.arcs[id]).filter(Boolean);
  const characters = (location.characterIds || []).map((id) => archive.index.characters[id]).filter(Boolean);
  const videos = getVideosForLocation(archive, location.id);
  return (
    <div className="card stack" id={`loc-${location.id}`}>
      <h3>{location.name}</h3>
      {location.description && <p className="secondary small">{location.description}</p>}
      {arcs.length > 0 && <div className="tag-list">{arcs.map((a) => <Link key={a.id} className="badge badge-gold" to={ROUTES.arc(a.id)}>{a.title}</Link>)}</div>}
      {characters.length > 0 && <div className="tag-list">{characters.map((c) => <Link key={c.id} className="badge" to={ROUTES.character(c.id)}>{c.name}</Link>)}</div>}
      {videos.length > 0 && <ul className="list-plain">{videos.slice(0, 5).map((v) => <li key={v.id}><Link className="link" to={ROUTES.video(v.id)}>{v.title}</Link></li>)}</ul>}
    </div>
  );
}
