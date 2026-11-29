import { Link } from 'react-router-dom';
import CharacterRelationships from './CharacterRelationships';
import Badge from '../common/Badge';
import CharacterFace from './CharacterFace';
import CharacterStatusInfo from './CharacterStatusInfo';
import VideoCard from '../videos/VideoCard';
import useArchive from '../../hooks/useArchive';
import { getVideosForCharacter } from '../../services/archiveService';
import { ROUTES } from '../../config/routes';
import T from '../common/T';

export default function CharacterProfile({ character }) {
  const archive = useArchive();
  const videos = getVideosForCharacter(archive, character.id);
  const arcs = (character.arcIds || []).map((id) => archive.index.arcs[id]).filter(Boolean);
  return (
    <div className="stack">
      <div className="row" style={{ alignItems: 'flex-start', gap: 24 }}>
        {character.image ? <img className="portrait" src={character.image} alt={character.name} /> : <CharacterFace character={character} size={80} />}
        <div className="stack" style={{ flex: 1, minWidth: 240 }}>
          <h1>{character.name}</h1>
          <CharacterStatusInfo character={character} />
          {character.description && <p className="prose">{character.description}</p>}
          {character.source === 'unstable-universe-wiki' && <p className="summary-note"><a className="link" href="https://unstable-universe-mc.fandom.com/wiki/Unstable_Universe_Wiki" target="_blank" rel="noreferrer noopener">Unstable Universe Wiki</a> via unstable-atlas/timeline · CC BY-SA 3.0</p>}
          {(character.affiliations || []).length > 0 && <div className="tag-list">{character.affiliations.map((a) => <Badge key={a} variant="gold">{a}</Badge>)}</div>}
        </div>
      </div>
      {arcs.length > 0 && <><h3><T>Story arcs</T></h3><div className="tag-list">{arcs.map((a) => <Link key={a.id} to={ROUTES.arc(a.id)} className="badge badge-gold">{a.title}</Link>)}</div></>}
      {character.connection && (
        <section className="stack">
          <h3><T>Connections</T></h3>
          <div className="card stack">
            <div className="row connection-edge"><strong>{character.name}</strong><span className="gold" aria-hidden="true">↔</span><strong className="gold">{character.connection.with}</strong><Badge variant="gold">{character.connection.label}</Badge></div>
            <p className="secondary small">{character.connection.text}</p>
          </div>
        </section>
      )}
      <CharacterRelationships character={character} />
      <section className="section">
        <div className="section-head"><h2><T>Appearances</T></h2></div>
        {videos.length ? <div className="video-grid">{videos.map((v) => <VideoCard key={v.id} video={v} />)}</div> : <p className="muted"><T>No video summaries list this character yet.</T></p>}
      </section>
    </div>
  );
}
