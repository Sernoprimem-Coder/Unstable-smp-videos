import useSettings from '../../hooks/useSettings';
import useT from '../../hooks/useT';
import usePublishedAt, { useMinute } from '../../hooks/usePublishedAt';
import { formatDate, formatDateTime } from '../../utils/formatDate';
import { HOUR, relativeTime } from '../../utils/uploadTime';

// When the video came out. Cards: "3 hours ago" for the first two days, then the date. Video page (full): always "Uploaded 3 hours ago"
// plus the exact date and time. The exact time is looked up from YouTube; until it arrives (or if it can't) the date is shown.
export default function UploadTime({ video, full = false }) {
  const { language } = useSettings();
  const t = useT();
  const day = Date.now() - Date.parse(`${video.uploadDate}T00:00:00Z`) < 8 * 24 * HOUR;   // only recent cards ask YouTube
  const at = usePublishedAt(video, full || day);
  useMinute();
  if (!at) return <span>{formatDate(video.uploadDate)}</span>;
  const recent = Date.now() - at < 48 * HOUR;
  if (full) return <span className="upload-full" title={formatDateTime(at)}><strong>{t('Uploaded')} {relativeTime(at, language)}</strong><small>{formatDateTime(at)}</small></span>;
  return recent ? <span title={formatDateTime(at)}>{relativeTime(at, language)}</span> : <span title={formatDateTime(at)}>{formatDate(video.uploadDate)}</span>;
}
