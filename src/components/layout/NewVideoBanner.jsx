import { Link } from 'react-router-dom';
import { Sparkles, X } from 'lucide-react';
import useArchive from '../../hooks/useArchive';
import useLocalStorage from '../../hooks/useLocalStorage';
import useT from '../../hooks/useT';
import { creatorName } from '../../services/archiveService';
import CreatorAvatar from '../creators/CreatorAvatar';
import { APP_CONFIG } from '../../app/AppConfig';
import { ROUTES } from '../../config/routes';

const FRESH_DAYS = 5;
const ageDays = (date) => (Date.now() - Date.parse(`${date}T00:00:00Z`)) / 864e5;

// "New Unstable video!" strip: shows only the newest upload, for 5 days after its upload date (or until dismissed). A newer upload replaces it and restarts the 5 days.
export default function NewVideoBanner() {
  const archive = useArchive();
  const t = useT();
  const [dismissed, setDismissed] = useLocalStorage(APP_CONFIG.storageKeys.bannerDismissed, '');
  const latest = archive.videos.reduce((best, v) => (v.uploadDate && (!best || v.uploadDate > best.uploadDate) ? v : best), null);
  if (!latest || dismissed === latest.id) return null;
  const age = ageDays(latest.uploadDate);
  if (Number.isNaN(age) || age > FRESH_DAYS) return null;
  return (
    <div className="new-video-banner" role="status">
      <Sparkles size={16} aria-hidden="true" />
      <strong>{t('New Unstable video!')}</strong>
      <Link className="link nvb-title" to={ROUTES.video(latest.id)}>{latest.title}</Link>
      <span className="nvb-creator">
        <CreatorAvatar creator={archive.index.creators[latest.creatorId] || { name: creatorName(archive, latest.creatorId) }} size={28} />
        <span>{creatorName(archive, latest.creatorId)}</span>
      </span>
      <Link className="btn btn-sm btn-primary" to={ROUTES.video(latest.id)}>{t('Watch now')}</Link>
      <button type="button" className="nvb-close" aria-label={t('Close')} onClick={() => setDismissed(latest.id)}><X size={16} aria-hidden="true" /></button>
    </div>
  );
}
