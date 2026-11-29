import CreatorAvatar from './CreatorAvatar';
import useArchive from '../../hooks/useArchive';
import { creatorName } from '../../services/archiveService';

// Creator name tag with the channel's profile picture next to it.
export default function CreatorBadge({ creatorId, variant }) {
  const archive = useArchive();
  const creator = archive.index.creators[creatorId] || { name: creatorId };
  return (
    <span className={`badge badge-creator${variant ? ` badge-${variant}` : ''}`}>
      <CreatorAvatar creator={creator} size={18} />
      {creatorName(archive, creatorId)}
    </span>
  );
}
