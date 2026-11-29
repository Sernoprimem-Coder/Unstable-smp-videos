import { Link } from 'react-router-dom';
import useArchive from '../../hooks/useArchive';
import { ROUTES } from '../../config/routes';
import T from '../common/T';

export default function CharacterRelationships({ character }) {
  const archive = useArchive();
  const rels = (character.relationships || []).map((r) => ({ ...r, other: archive.index.characters[r.characterId] })).filter((r) => r.other);
  if (!rels.length) return null;
  return (
    <section className="stack">
      <h3><T>Relationships</T></h3>
      <ul className="list-plain">{rels.map((r) => <li key={r.characterId}><Link className="link" to={ROUTES.character(r.characterId)}>{r.other.name}</Link>{r.type ? `: ${r.type}` : ''}{r.note ? <span className="muted"> ({r.note})</span> : null}</li>)}</ul>
    </section>
  );
}
