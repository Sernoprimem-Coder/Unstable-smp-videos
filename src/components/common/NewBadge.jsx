import Badge from './Badge';
import useArchive from '../../hooks/useArchive';
import useT from '../../hooks/useT';
import { loadSeen, newFor } from '../../utils/newVideos';

export default function NewBadge({ seenKey, videos }) {
  const t = useT();
  const all = useArchive().videos;
  const n = newFor(loadSeen(all), seenKey, videos).length;
  return n ? <Badge variant="gold">{n} {t('new')}</Badge> : null;
}
