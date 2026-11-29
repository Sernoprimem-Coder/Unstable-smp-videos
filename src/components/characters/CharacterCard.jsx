import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import CharacterFace from './CharacterFace';
import StatusBadge from './StatusBadge';
import { getStatus } from '../../utils/characterStatus';
import { ROUTES } from '../../config/routes';

export default function CharacterCard({ character }) {
  return (
    <Link to={ROUTES.character(character.id)} className="card card-link stack">
      <div className="row"><CharacterFace character={character} size={40} /><h3>{character.name}</h3></div>
      {character.description && <p className="secondary small clamp-3">{character.description}</p>}
      {getStatus(character.id) && <div className="tag-list"><StatusBadge status={getStatus(character.id).status} characterId={character.id} /></div>}
      {(character.affiliations || []).length > 0 && <div className="tag-list">{character.affiliations.map((a) => <Badge key={a}>{a}</Badge>)}</div>}
    </Link>
  );
}
