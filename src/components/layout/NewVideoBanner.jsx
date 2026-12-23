import { useEffect, useState } from 'react';
import { loadAnnouncement } from '../../services/announceService';
import { Link } from 'react-router-dom';
import { Sparkles, X } from 'lucide-react';
import useArchive from '../../hooks/useArchive';
import useLocalStorage from '../../hooks/useLocalStorage';
import useT from '../../hooks/useT';
import { creatorName } from '../../services/archiveService';
import Thumbnail from '../common/Thumbnail';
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
  const [ann, setAnn] = useState(null);
  useEffect(() => {
    const load = () => loadAnnouncement().then(setAnn);
    load();
    const timer = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);
  // The owner's own banner wins over the automatic "newest upload" one.
  const gone = String(dismissed || '').split(',');
  const own = ann?.banner && ann.until > Date.now() && !gone.includes(ann.id) && archive.index.videos[ann.videoId];
  const newest = archive.videos.reduce((best, v) => (v.uploadDate && (!best || v.uploadDate > best.uploadDate) ? v : best), null);
  const latest = own ? { ...own, title: ann.title, creatorId: ann.creatorId } : newest;
  if (!latest || !own) return null; // new uploads get the one-time animation (LaunchShow); this strip is for the owner's own announcement
  if (!own && (gone.includes(latest.id) || !(ageDays(latest.uploadDate) <= FRESH_DAYS))) return null;
  return (
    <div className="new-video-banner nvb-pro" role="status">
      <Link className="nvb-thumb" to={ROUTES.video(latest.id)}><Thumbnail key={latest.id} video={latest} loading="eager" /></Link>
      <Sparkles size={16} aria-hidden="true" />
      <strong>{own ? ann.message || t('Featured video') : t('New Unstable video!')}</strong>
      <Link className="link nvb-title" to={ROUTES.video(latest.id)}>{latest.title}</Link>
      <span className="nvb-creator">
        <CreatorAvatar creator={archive.index.creators[latest.creatorId] || { name: creatorName(archive, latest.creatorId) }} size={28} />
        <span>{creatorName(archive, latest.creatorId)}</span>
      </span>
      <Link className="btn btn-sm btn-primary" to={ROUTES.video(latest.id)}>{t('Watch now')}</Link>
      <button type="button" className="nvb-close" aria-label={t('Close')} onClick={() => setDismissed([ann?.id, newest?.id, latest.id].filter(Boolean).join(','))}><X size={16} aria-hidden="true" /></button>
    </div>
  );
}
