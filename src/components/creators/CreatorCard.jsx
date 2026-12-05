import { Link } from 'react-router-dom';
import CreatorAvatar from './CreatorAvatar';
import Badge from '../common/Badge';
import useArchive from '../../hooks/useArchive';
import { getCreatorStats, getVideosForCreator } from '../../services/archiveService';
import { ROUTES } from '../../config/routes';
import T from '../common/T';
import Count from '../common/Count';
import NewBadge from '../common/NewBadge';

export { default as CreatorAvatar } from './CreatorAvatar';

export default function CreatorCard({ creator }) {
  const archive = useArchive();
  const stats = getCreatorStats(archive, creator.id);
  return (
    <Link to={ROUTES.creator(creator.id)} className="card card-link creator-card">
      <div className="creator-head"><CreatorAvatar creator={creator} size={64} /><div className="creator-info"><h3>{creator.name}</h3>{creator.verified ? <Badge variant="success"><T>Verified channel</T></Badge> : null} <NewBadge seenKey={`creator:${creator.id}`} videos={getVideosForCreator(archive, creator.id)} /></div></div>
      <p className="secondary small"><Count n={stats.videoCount} word="video" />, <Count n={stats.arcIds.length} word="arc" /></p>
    </Link>
  );
}
