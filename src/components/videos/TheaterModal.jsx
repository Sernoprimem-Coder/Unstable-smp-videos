import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X, ExternalLink, Check, SkipForward } from 'lucide-react';
import VideoPlayer from './VideoPlayer';
import Button from '../common/Button';
import IconButton from '../common/IconButton';
import CreatorAvatar from '../creators/CreatorAvatar';
import useArchive from '../../hooks/useArchive';
import useWatchHistory from '../../hooks/useWatchHistory';
import useT from '../../hooks/useT';
import useSettings from '../../hooks/useSettings';
import { getVideoSummary, getNextVideos } from '../../services/videoService';
import { creatorName } from '../../services/archiveService';
import { formatDate } from '../../utils/formatDate';
import { formatDuration } from '../../utils/formatDuration';
import { ROUTES } from '../../config/routes';

// Big 16:9 "cinema" window over the page. Esc, the X or a click on the dark area closes it.
export default function TheaterModal({ video, onClose, onChange }) {
  const archive = useArchive();
  const t = useT();
  const { language } = useSettings();
  const { isWatched, markWatched } = useWatchHistory();
  const closeRef = useRef(null);
  const summary = getVideoSummary(archive, video);
  const next = getNextVideos(archive, video, 1)[0];
  const watched = isWatched(video.id);
  const chars = (summary?.characterIds || []).map((id) => archive.index.characters[id]).filter(Boolean).slice(0, 8);
  const text = summary ? (language === 'ar' && summary.summaryAr ? summary.summaryAr : summary.summary) : '';

  useEffect(() => {
    const opener = document.activeElement;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); opener?.focus?.(); };
  }, [onClose]);

  return (
    <div className="theater-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="theater-panel" role="dialog" aria-modal="true" aria-label={video.title}>
        <div className="theater-head">
          <h3 className="theater-title">{video.title}</h3>
          <span ref={closeRef} tabIndex={-1}><IconButton icon={X} label={t('Close')} onClick={onClose} /></span>
        </div>
        <VideoPlayer video={video} autoplay key={video.id} />
        <div className="theater-meta">
          <Link to={ROUTES.creator(video.creatorId)} className="link creator-chip" onClick={onClose}>
            <CreatorAvatar creator={archive.index.creators[video.creatorId] || { name: video.creatorId }} size={22} />{creatorName(archive, video.creatorId)}
          </Link>
          <span className="muted">{formatDate(video.uploadDate)}</span>
          {video.duration && <span className="muted">{formatDuration(video.duration)}</span>}
        </div>
        {text && <p className="theater-summary secondary">{text}</p>}
        {chars.length > 0 && (
          <div className="tag-list">{chars.map((c) => <Link key={c.id} className="badge badge-gold" to={ROUTES.character(c.id)} onClick={onClose}>{c.name}</Link>)}</div>
        )}
        <div className="row theater-actions video-actions">
          <Button icon={Check} onClick={() => markWatched(video.id, !watched)}>{watched ? t('Watched') : t('Mark as watched')}</Button>
          {next && <Button icon={SkipForward} onClick={() => onChange(next)}>{t('Next in arc')}</Button>}
          <Button icon={ExternalLink} to={ROUTES.video(video.id)} onClick={onClose}>{t('Open full page')}</Button>
        </div>
      </div>
    </div>
  );
}
