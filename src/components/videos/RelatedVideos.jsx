import VideoCard from './VideoCard';
import useArchive from '../../hooks/useArchive';
import { getRelatedVideos } from '../../services/videoService';
import T from '../common/T';

export default function RelatedVideos({ video }) {
  const archive = useArchive();
  const related = getRelatedVideos(archive, video, 8);
  if (!related.length) return null;
  return (
    <section className="section">
      <div className="section-head"><h2><T>Related videos</T></h2></div>
      <div className="video-grid">{related.map((v) => <VideoCard key={v.id} video={v} />)}</div>
    </section>
  );
}
