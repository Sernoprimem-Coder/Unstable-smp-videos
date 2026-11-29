import { Link } from 'react-router-dom';
import CreatorAvatar from '../creators/CreatorAvatar';
import useArchive from '../../hooks/useArchive';
import { getVideosForCreator } from '../../services/archiveService';
import { ROUTES } from '../../config/routes';

import useT from '../../hooks/useT';
import Count from '../common/Count';

export default function ChoosePerspective() {
  const t = useT();
  const archive = useArchive();
  return (
    <section className="section">
      <div className="section-head"><h2>{t('Choose a perspective')}</h2><Link className="link small" to={ROUTES.creators}>{t('All creators')}</Link></div>
      <div className="perspective-grid">
        {archive.creators.map((c) => (
          <Link key={c.id} to={ROUTES.creator(c.id)} className="perspective card-link">
            <CreatorAvatar creator={c} size={64} className="perspective-avatar" />
            <strong>{c.name}</strong>
            <span className="muted small"><Count n={getVideosForCreator(archive, c.id).length} word="video" /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
