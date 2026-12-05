import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, CalendarDays, Check, Clock, ExternalLink, FileText, Heart, PictureInPicture2 } from 'lucide-react';
import CreatorAvatar from '../creators/CreatorAvatar';
import VideoViews from './VideoViews';
import Button from '../common/Button';
import useArchive from '../../hooks/useArchive';
import useFavorites from '../../hooks/useFavorites';
import useWatchHistory from '../../hooks/useWatchHistory';
import useMiniPlayer from '../../hooks/useMiniPlayer';
import { creatorName } from '../../services/archiveService';
import { getWatchUrl } from '../../services/youtubeService';
import { formatDate } from '../../utils/formatDate';
import { formatDuration } from '../../utils/formatDuration';
import { ROUTES } from '../../config/routes';
import T from '../common/T';
import useT from '../../hooks/useT';
import useSettings from '../../hooks/useSettings';
import { getStats } from '../../services/commentsService';
import useVideoStats from '../../hooks/useVideoStats';
import '../videos/VideoComments.css';

const PART_RE = /(https?:\/\/[^\s<>"')]+|#[\p{L}\p{N}_]+)/gu;
// Description text with clickable links and blue hashtags, like YouTube.
const linkify = (text) => text.split(PART_RE).map((part, i) => {
  if (i % 2 === 0) return part;
  return part.startsWith('#') ? <span key={i} className="vd-tag">{part}</span> : <a key={i} href={part} target="_blank" rel="noopener noreferrer">{part}</a>;
});

function Description({ text, views, date }) {
  const t = useT();
  const { language } = useSettings();
  const [full, setFull] = useState(false);
  const long = text.length > 500 || text.split('\n').length > 8;
  const tags = [...new Set(text.match(/#[\p{L}\p{N}_]+/gu) || [])].slice(0, 3);
  return (
    <div className="vd-box" id="video-description">
      <div className="vd-head" dir="auto">
        {views != null && <span>{views.toLocaleString(language)} {t('views')}</span>}
        {date && <span>{formatDate(date)}</span>}
        {tags.map((x) => <span key={x} className="vd-tag">{x}</span>)}
      </div>
      <p className={`vd-text${long && !full ? ' is-clamped' : ''}`} dir="auto">{linkify(text)}</p>
      {long && <button type="button" className="yt-link" onClick={() => setFull(!full)}>{t(full ? 'Show less' : '...more')}</button>}
    </div>
  );
}

export default function VideoDetails({ video }) {
  const t = useT();
  const { language } = useSettings();
  const [info, setInfo] = useState({ description: '', owner: '', published: '' });
  const [showDesc, setShowDesc] = useState(false);
  const stats = useVideoStats(video.id);
  const archive = useArchive();
  const creator = archive.index.creators[video.creatorId] || { name: video.creatorId };
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isWatched, markWatched } = useWatchHistory();
  const { openMini } = useMiniPlayer();
  const fav = isFavorite(video.id);
  const watched = isWatched(video.id);
  useEffect(() => {
    let alive = true;
    setInfo({ description: '', owner: '', published: '' });
    setShowDesc(false);
    getStats(video.id).then((d) => { if (alive) setInfo({ description: d.description || '', owner: d.owner || '', published: d.published || '' }); }).catch(() => {});
    return () => { alive = false; };
  }, [video.id]);
  const description = (info.description || video.description || '').trim();
  const arcs = (video.arcIds || []).map((id) => archive.index.arcs[id]).filter(Boolean);
  return (
    <div className="stack">
      <h1>{video.title}</h1>
      <div className="video-meta">
        <Link to={ROUTES.creator(video.creatorId)} className="meta-creator">
          <CreatorAvatar creator={creator} size={30} />
          <span>{creatorName(archive, video.creatorId)}</span>
          {creator.verified && <BadgeCheck size={16} className="verified-tick" aria-label={t('Verified channel')} />}
        </Link>
        <VideoViews videoId={video.id} />
        <span className="meta-pill"><CalendarDays size={14} aria-hidden="true" />{formatDate(video.uploadDate)}</span>
        {video.duration && <span className="meta-pill"><Clock size={14} aria-hidden="true" />{formatDuration(video.duration)}</span>}
      </div>
      <div className="row video-actions">
        <Button icon={Heart} active={fav} onClick={() => toggleFavorite(video.id)}>{fav ? 'Favorited' : 'Add to favorites'}</Button>
        <Button icon={Check} active={watched} onClick={() => markWatched(video.id, !watched)}>{watched ? 'Watched' : 'Mark as watched'}</Button>
        {description && <Button icon={FileText} active={showDesc} onClick={() => setShowDesc(!showDesc)} aria-expanded={showDesc} aria-controls="video-description">{showDesc ? 'Hide description' : 'Description'}</Button>}
        <Button icon={PictureInPicture2} onClick={() => openMini(video)}>Mini player</Button>
        <Button icon={ExternalLink} href={video.sourceUrl || getWatchUrl(video.id)}><T>YouTube</T></Button>
      </div>
      {arcs.length > 0 && <div className="tag-list">{arcs.map((a) => <Link key={a.id} to={ROUTES.arc(a.id)} className="badge badge-gold">{a.title}</Link>)}</div>}
      {showDesc && description && <Description text={description} views={stats.views} date={info.published || video.uploadDate} />}
      {(video.tags || []).length > 0 && <div className="tag-list">{video.tags.map((t) => <Link key={t} to={`${ROUTES.videos}?q=${encodeURIComponent(t)}`} className="badge">{t}</Link>)}</div>}
    </div>
  );
}
