import { useNavigate } from 'react-router-dom';
import { Maximize2, X } from 'lucide-react';
import VideoPlayer from './VideoPlayer';
import IconButton from '../common/IconButton';
import useMiniPlayer from '../../hooks/useMiniPlayer';
import useT from '../../hooks/useT';
import { ROUTES } from '../../config/routes';

// Small floating player. Stays mounted across page changes, so playback is never interrupted.
export default function MiniPlayer() {
  const { video, closeMini } = useMiniPlayer();
  const navigate = useNavigate();
  const t = useT();
  if (!video) return null;
  const expand = () => { closeMini(); navigate(ROUTES.video(video.id), { state: { autoplay: true } }); };
  return (
    <div className="mini-player" role="region" aria-label={t('Mini player')}>
      <div className="mini-head">
        <span className="mini-title" title={video.title}>{video.title}</span>
        <IconButton icon={Maximize2} label={t('Open full page')} onClick={expand} />
        <IconButton icon={X} label={t('Close')} onClick={closeMini} />
      </div>
      <VideoPlayer video={video} autoplay key={video.id} />
    </div>
  );
}
