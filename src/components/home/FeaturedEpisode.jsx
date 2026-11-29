import { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import Button from '../common/Button';
import Thumbnail from '../common/Thumbnail';
import VideoPlayer from '../videos/VideoPlayer';
import useArchive from '../../hooks/useArchive';
import { creatorName } from '../../services/archiveService';
import { getWatchUrl } from '../../services/youtubeService';
import { formatDate } from '../../utils/formatDate';
import { ROUTES } from '../../config/routes';
import { Link } from 'react-router-dom';
import T from '../common/T';
import useT from '../../hooks/useT';

// Latest upload, playable in place.
export default function FeaturedEpisode() {
  const t = useT();
  const archive = useArchive();
  const [playing, setPlaying] = useState(false);
  const video = archive.videos[0];
  if (!video) return null;
  return (
    <section className="featured card" aria-label="Featured episode">
      <div className="featured-media">
        {playing ? <VideoPlayer video={video} /> : (
          <button type="button" className="featured-poster" onClick={() => setPlaying(true)} aria-label={`Play ${video.title}`}>
            <Thumbnail video={video} loading="eager" />
            <span className="play-badge"><Play size={26} aria-hidden="true" /></span>
          </button>
        )}
      </div>
      <div className="featured-body">
        <span className="eyebrow">{t('Featured episode · ')}{creatorName(archive, video.creatorId)}</span>
        <h2 className="spoiler-item"><Link to={ROUTES.video(video.id)}>{video.title}</Link></h2>
        <p className="muted small">{t('Latest upload · ')}{formatDate(video.uploadDate)}</p>
        <div className="row">
          <Button variant="primary" icon={Play} onClick={() => setPlaying(true)}><T>Watch here</T></Button>
          <Button icon={ExternalLink} href={getWatchUrl(video.id)}><T>YouTube</T></Button>
        </div>
      </div>
    </section>
  );
}
