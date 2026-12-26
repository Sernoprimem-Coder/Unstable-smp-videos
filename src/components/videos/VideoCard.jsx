import { Link } from 'react-router-dom';
import { Heart, Check } from 'lucide-react';
import CreatorAvatar from '../creators/CreatorAvatar';
import useViews, { shortNum } from '../../hooks/useViews';
import Thumbnail from '../common/Thumbnail';
import Badge from '../common/Badge';
import IconButton from '../common/IconButton';
import useArchive from '../../hooks/useArchive';
import useFavorites from '../../hooks/useFavorites';
import useWatchHistory from '../../hooks/useWatchHistory';
import { creatorName } from '../../services/archiveService';
import UploadTime from './UploadTime';
import useDuration from '../../hooks/useDuration';
import { formatDuration } from '../../utils/formatDuration';
import { ROUTES } from '../../config/routes';
import T from '../common/T';
import '../../styles/cards-fix.css';

export default function VideoCard({ video }) {
  const archive = useArchive();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { isWatched, getProgressPercent } = useWatchHistory();
  const progress = getProgressPercent(video.id);
  const fav = isFavorite(video.id);
  const length = useDuration(video);
  const views = useViews([video.id])[video.id];
  return (
    <article className="video-card">
      <div className="thumb-box">
        <Link to={ROUTES.video(video.id)} className="thumb" aria-label={`Open ${video.title}`}>
          <Thumbnail video={video} />
          {views != null && <span className="view-badge">{shortNum(views)} <T>views</T></span>}
          {length > 0 && <span className="duration">{formatDuration(length)}</span>}
          {progress > 0 && <div className="progress"><span style={{ width: `${progress}%` }} /></div>}
        </Link>
      </div>
      <IconButton className="fav" icon={Heart} label={fav ? 'Remove from favorites' : 'Add to favorites'} active={fav} size={18} onClick={() => toggleFavorite(video.id)} />
      <div className="body">
        <h3><Link to={ROUTES.video(video.id)}>{video.title}</Link></h3>
        <div className="vc-stats">
          {views != null && <span>{shortNum(views)} <T>views</T></span>}
          {length > 0 && <span>{formatDuration(length)}</span>}
        </div>
        <div className="meta">
          <Link to={ROUTES.creator(video.creatorId)} className="link creator-chip"><CreatorAvatar creator={archive.index.creators[video.creatorId] || { name: video.creatorId }} size={20} />{creatorName(archive, video.creatorId)}</Link>
          <UploadTime video={video} />
          {isWatched(video.id) && <Badge variant="success"><Check size={12} aria-hidden="true" /><T>Watched</T></Badge>}
        </div>
      </div>
    </article>
  );
}
