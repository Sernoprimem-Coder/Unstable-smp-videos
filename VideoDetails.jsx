import { Link } from 'react-router-dom';
import { BadgeCheck, CalendarDays, Check, Clock, ExternalLink, Heart, PictureInPicture2 } from 'lucide-react';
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

export default function VideoDetails({ video }) {
  const t = useT();
  const archive = useArchive();
  const creator = archive.index.creators[video.creatorId] || { name: video.creatorId };
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isWatched, markWatched } = useWatchHistory();
  const { openMini } = useMiniPlayer();
  const fav = isFavorite(video.id);
  const watched = isWatched(video.id);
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
        <Button icon={PictureInPicture2} onClick={() => openMini(video)}>Mini player</Button>
        <Button icon={ExternalLink} href={video.sourceUrl || getWatchUrl(video.id)}><T>YouTube</T></Button>
      </div>
      {arcs.length > 0 && <div className="tag-list">{arcs.map((a) => <Link key={a.id} to={ROUTES.arc(a.id)} className="badge badge-gold">{a.title}</Link>)}</div>}
      {video.description && <p className="prose">{video.description}</p>}
      {(video.tags || []).length > 0 && <div className="tag-list">{video.tags.map((t) => <Link key={t} to={`${ROUTES.videos}?q=${encodeURIComponent(t)}`} className="badge">{t}</Link>)}</div>}
    </div>
  );
}
