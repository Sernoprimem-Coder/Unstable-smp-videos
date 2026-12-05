import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, CalendarDays, Check, Clock, ExternalLink, Eye, FileText, Heart, PictureInPicture2, User, Youtube } from 'lucide-react';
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
import { getStats, getTitles } from '../../services/commentsService';
import useVideoStats from '../../hooks/useVideoStats';
import { getIdentity } from '../../utils/commenterIdentity';
import { TIME_TOKEN, seekVideo, timeToSeconds, urlSeconds } from '../../utils/timestamps';
import '../videos/VideoComments.css';

const PART_RE = new RegExp(`(https?://[^\\s<>"')]+|#[\\p{L}\\p{N}_]+|@[\\p{L}\\p{N}_.-]+|${TIME_TOKEN})`, 'gu');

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

const YT_ID = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^\s#]*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/;
const videoIdOf = (url) => url.match(YT_ID)?.[1] || '';

// A linked YouTube video: a pill with the red icon and the video's title. Videos that are in the archive open inside the app.
function VideoLink({ url, id, title, inApp, currentId, onTime }) {
  const at = urlSeconds(url);
  const label = <><Youtube size={15} className="vd-yt-icon" aria-hidden="true" /><span>{title ? `• ${title}` : url.replace(/^https?:\/\/(www\.)?/, '')}</span></>;
  if (at && id === currentId && onTime) return <button type="button" className="vd-yt" onClick={() => onTime(at)}>{label}</button>;
  return inApp
    ? <Link to={ROUTES.video(id)} state={at ? { start: at, autoplay: true } : undefined} className="vd-yt">{label}</Link>
    : <a href={url} target="_blank" rel="noopener noreferrer" className="vd-yt">{label}</a>;
}

// Description text: links, hashtags and @mentions are blue and clickable, like YouTube.
export function Rich({ text, identify, titles = {}, videos, currentId, onTime }) {
  return text.split(PART_RE).map((part, i) => {
    if (i % 2 === 0) return part;
    if (/^\d/.test(part)) {
      const seconds = timeToSeconds(part);
      return seconds == null || !onTime ? part : <button key={i} type="button" className="vd-time" dir="ltr" onClick={() => onTime(seconds)}>{part}</button>;
    }
    if (part.startsWith('#')) return <span key={i} className="vd-tag">{part}</span>;
    if (part.startsWith('@')) return <Mention key={i} text={part} who={identify({ name: part.replace(/[.-]+$/, '') })} />;
    const id = videoIdOf(part);
    if (id) return <VideoLink key={i} url={part} id={id} title={titles[id] || videos[id]?.title} inApp={!!videos[id]} currentId={currentId} onTime={onTime} />;
    return <a key={i} href={part} target="_blank" rel="noopener noreferrer">{part}</a>;
  });
}

function Description({ videoId, text, views, date }) {
  const t = useT();
  const { language } = useSettings();
  const archive = useArchive();
  const [full, setFull] = useState(false);
  const [titles, setTitles] = useState({});
  const ids = [...new Set((text.match(/https?:\/\/[^\s<>"')]+/g) || []).map(videoIdOf).filter(Boolean))];
  const idKey = ids.join(',');
  useEffect(() => {
    let alive = true;
    if (idKey) getTitles(idKey.split(',')).then((r) => { if (alive) setTitles(r); }).catch(() => {});
    return () => { alive = false; };
  }, [idKey]);
  const long = text.length > 600 || text.split('\n').length > 10;
  const tags = [...new Set(text.match(/#[\p{L}\p{N}_]+/gu) || [])].slice(0, 3);
  return (
    <div className="vd-box" id="video-description">
      <div className="vd-head" dir="auto">
        {views != null && <span className="vd-chip"><Eye size={14} aria-hidden="true" />{views.toLocaleString(language)} {t('views')}</span>}
        {date && <span className="vd-chip"><CalendarDays size={14} aria-hidden="true" />{formatDate(date)}</span>}
        {tags.map((x) => <span key={x} className="vd-tag vd-chip is-tag">{x}</span>)}
      </div>
      <p className={`vd-text${long && !full ? ' is-clamped' : ''}`} dir="auto"><Rich text={text} identify={getIdentity(archive)} titles={titles} videos={archive.index.videos} currentId={videoId} onTime={(s) => seekVideo(videoId, s)} /></p>
      {long && <button type="button" className="vd-more" onClick={() => setFull(!full)}>{t(full ? 'Show less' : '...more')}</button>}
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
      {showDesc && description && <Description videoId={video.id} text={description} views={stats.views} date={info.published || video.uploadDate} />}
      {(video.tags || []).length > 0 && <div className="tag-list">{video.tags.map((t) => <Link key={t} to={`${ROUTES.videos}?q=${encodeURIComponent(t)}`} className="badge">{t}</Link>)}</div>}
    </div>
  );
}
