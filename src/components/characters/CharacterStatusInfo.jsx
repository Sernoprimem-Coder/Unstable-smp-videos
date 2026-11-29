import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import useArchive from '../../hooks/useArchive';
import useT from '../../hooks/useT';
import { getStatus, lastSeenVideo, videosByLegacy } from '../../utils/characterStatus';
import { creatorName } from '../../services/archiveService';
import { ROUTES } from '../../config/routes';

export default function CharacterStatusInfo({ character }) {
  const archive = useArchive();
  const t = useT();
  const info = getStatus(character.id);
  if (!info) return null;
  const died = info.status === 'dead' ? videosByLegacy(archive, info.diedIn) : [];
  const seen = info.status === 'dead' && !died.length ? lastSeenVideo(archive, character.id) : null;
  const link = (v) => <Link key={v.id} className="link" to={ROUTES.video(v.id)}>{v.legacyId} · {v.title} <span className="muted">({creatorName(archive, v.creatorId)})</span></Link>;
  return (
    <div className="stack status-info">
      <div className="row"><StatusBadge status={info.status} characterId={character.id} /></div>
      {info.note && <p className="secondary small spoiler-item">{info.note}</p>}
      {died.length > 0 && <div className="stack spoiler-item"><span className="muted small">{t('Died in')}</span>{died.map(link)}</div>}
      {seen && <div className="stack spoiler-item"><span className="muted small">{t('Last seen in')}</span>{link(seen)}</div>}
    </div>
  );
}
