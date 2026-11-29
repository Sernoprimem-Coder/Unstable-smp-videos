import { Link } from 'react-router-dom';
import { ROUTES } from '../../config/routes';

export default function MapCard({ map }) {
  return (
    <Link to={ROUTES.map(map.id)} className="card card-link stack">
      {map.image && <div className="thumb"><img src={map.image} alt="" loading="lazy" /></div>}
      <h3>{map.name}</h3>
      {map.description && <p className="secondary small">{map.description}</p>}
    </Link>
  );
}
