import { Eye } from 'lucide-react';
import RollingNumber from '../common/RollingNumber';
import useVideoStats from '../../hooks/useVideoStats';
import useSettings from '../../hooks/useSettings';
import useT from '../../hooks/useT';

export default function VideoViews({ videoId }) {
  const t = useT();
  const { language } = useSettings();
  const { views, busy, refresh } = useVideoStats(videoId);
  return (
    <button type="button" className="meta-pill meta-views" onClick={() => refresh(true)} aria-busy={busy} title={t('Refresh')} aria-label={`${views ?? ''} ${t('views')}`}>
      <Eye size={15} aria-hidden="true" />
      {views == null ? <span>—</span> : <RollingNumber value={views} language={language} />}
    </button>
  );
}
