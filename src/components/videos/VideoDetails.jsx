import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, CalendarDays, Check, Clock, ExternalLink, Eye, FileText, Heart, PictureInPicture2, Play, User } from 'lucide-react';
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
import UploadTime from './UploadTime';
import useDuration from '../../hooks/useDuration';
import useChannelSubs from '../../hooks/useChannelSubs';
import { formatDuration } from '../../utils/formatDuration';
import { ROUTES } from '../../config/routes';
import T from '../common/T';
import useT from '../../hooks/useT';
import useSettings from '../../hooks/useSettings';
import { getStats } from '../../services/commentsService';
import useVideoStats from '../../hooks/useVideoStats';
import { buildIdentity } from '../../utils/commenterIdentity';
import { TIME_TOKEN, timeToSeconds, urlSeconds, seekVideo } from '../../utils/timestamps';
import '../videos/VideoComments.css';

// Links, times (1:23 / 1:02:03), hashtags and @mentions.
const PART_RE = new RegExp(String.raw`(https?:\/\/[^\s<>"')]+|(?<![\d:])${TIME_TOKEN}(?![\d:])|#[\p{L}\p{N}_]+|@[\p{L}\p{N}_.-]+)`, 'gu');
const YT_ID = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/;

// One @mention: opens the creator or character page in the app, or the YouTube channel when the archive doesn't know it.
function Mention({ text, who }) {
  const name = text.replace(/[.-]+$/, '');
  const rest = text.slice(name.length);
  const body = <>{who?.kind === 'creator' ? <BadgeCheck size={13} aria-hidden="true" /> : who ? <User size={13} aria-hidden="true" /> : null}{name}</>;
  return (
    <>
      {who
        ? <Link to={who.to} className={`vd-mention is-${who.kind}`}>{body}</Link>
        : <a href={`https://www.youtube.com/${name}`} target="_blank" rel="noopener noreferrer" className="vd-mention">{body}</a>}
      {rest}
    </>
  );
}

// A link: a video that is in the archive opens inside the app; a time in the current video jumps there; anything else opens normally.
function Link_({ url, videos, currentId, onTime }) {
  const id = url.match(YT_ID)?.[1];
  const seconds = urlSeconds(url);
  if (id && id === currentId && seconds > 0 && onTime) return <button type="button" className="vd-time" onClick={() => onTime(seconds)}>{url}</button>;
  const known = id && videos?.[id];
  if (known) return <Link to={ROUTES.video(id)} className="vd-yt"><Play size={13} className="vd-yt-icon" aria-hidden="true" /><span>{known.title}</span></Link>;
  return <a href={url} target="_blank" rel="noopener noreferrer">{url}</a>;
}

// Text with clickable parts, like YouTube. Used by the description and the comments.
export function Rich({ text, identify, videos, currentId, onTime }) {
  return text.split(PART_RE).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part.startsWith('#')) return <span key={i} className="vd-tag">{part}</span>;
    if (part.startsWith('@')) return <Mention key={i} text={part} who={identify({ name: part.replace(/[.-]+$/, '') })} />;
    if (/^https?:/.test(part)) return <Link_ key={i} url={part} videos={videos} currentId={currentId} onTime={onTime} />;
    const seconds = timeToSeconds(part);
    if (seconds === null || !onTime) return part;
    return <button key={i} type="button" className="vd-time" onClick={() => onTime(seconds)}>{part}</button>;
  });
}

function Description({ text, views, date, videoId }) {
  const t = useT();
  const { language } = useSettings();
  const archive = useArchive();
  const [full, setFull] = useState(false);
  const long = text.length > 600 || text.split('\n').length > 10;
  const tags = [...new Set(text.match(/#[\p{L}\p{N}_]+/gu) || [])].slice(0, 3);
  const jump = (s) => { window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => seekVideo(videoId, s), 250); };
  return (
    <div className="vd-box" id="video-description">
      <div className="vd-head" dir="auto">
        {views != null && <span className="vd-chip"><Eye size={14} aria-hidden="true" />{views.toLocaleString(language)} {t('views')}</span>}
        {date && <span className="vd-chip"><CalendarDays size={14} aria-hidden="true" />{formatDate(date)}</span>}
        {tags.map((x) => <span key={x} className="vd-tag vd-chip is-tag">{x}</span>)}
      </div>
      <p className={`vd-text${long && !full ? ' is-clamped' : ''}`} dir="auto"><Rich text={text} identify={buildIdentity(archive)} videos={archive.index.videos} currentId={videoId} onTime={jump} /></p>
      {long && <button type="button" className="vd-more" onClick={() => setFull(!full)}>{t(full ? 'Show less' : '...more')}</button>}
    </div>
  );
}

export default function VideoDetails({ video }) {
  const t = useT();
  const [info, setInfo] = useState({ description: '', owner: '', published: '' });
  const [showDesc, setShowDesc] = useState(false);
  const stats = useVideoStats(video.id);
  const archive = useArchive();
  const creator = archive.index.creators[video.creatorId] || { name: video.creatorId };
  const subs = useChannelSubs(creator.channelId, creator.handle);
  const { language: lang } = useSettings();
  const subsText = subs == null ? '' : new Intl.NumberFormat(lang === 'ar' ? 'ar' : 'en', { notation: 'compact', maximumFractionDigits: 1 }).format(subs);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isWatched, markWatched } = useWatchHistory();
  const { openMini } = useMiniPlayer();
  const fav = isFavorite(video.id);
  const watched = isWatched(video.id);
  const length = useDuration(video);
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
          <span className="meta-creator-text"><span>{creatorName(archive, video.creatorId)}</span>{subsText && <small>{subsText} {t('subscribers')}</small>}</span>
          {creator.verified && <BadgeCheck size={16} className="verified-tick" aria-label={t('Verified channel')} />}
        </Link>
        <VideoViews videoId={video.id} />
        <span className="meta-pill"><CalendarDays size={14} aria-hidden="true" /><UploadTime video={video} full /></span>
        {length > 0 && <span className="meta-pill"><Clock size={14} aria-hidden="true" />{formatDuration(length)}</span>}
      </div>
      <div className="row video-actions">
        <Button icon={Heart} active={fav} onClick={() => toggleFavorite(video.id)}>{fav ? 'Favorited' : 'Add to favorites'}</Button>
        <Button icon={Check} active={watched} onClick={() => markWatched(video.id, !watched)}>{watched ? 'Watched' : 'Mark as watched'}</Button>
        {description && <Button icon={FileText} active={showDesc} onClick={() => setShowDesc(!showDesc)} aria-expanded={showDesc} aria-controls="video-description">{showDesc ? 'Hide description' : 'Description'}</Button>}
        <Button icon={PictureInPicture2} onClick={() => openMini(video)}>Mini player</Button>
        <Button icon={ExternalLink} href={video.sourceUrl || getWatchUrl(video.id)}><T>YouTube</T></Button>
      </div>
      {arcs.length > 0 && <div className="tag-list">{arcs.map((a) => <Link key={a.id} to={ROUTES.arc(a.id)} className="badge badge-gold">{a.title}</Link>)}</div>}
      {showDesc && description && <Description text={description} views={stats.views} date={info.published || video.uploadDate} videoId={video.id} />}
      {(video.tags || []).length > 0 && <div className="tag-list">{video.tags.map((x) => <Link key={x} to={`${ROUTES.videos}?q=${encodeURIComponent(x)}`} className="badge">{x}</Link>)}</div>}
    </div>
  );
}
