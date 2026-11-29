import VideoCard from './VideoCard';
import useArchive from '../../hooks/useArchive';
import { getOtherPerspectives } from '../../services/videoService';
import T from '../common/T';

export default function CreatorPerspectives({ video }) {
  const archive = useArchive();
  const others = getOtherPerspectives(archive, video);
  if (!others.length) return null;
  return (
    <section className="section">
      <div className="section-head"><h2><T>Other creator perspectives</T></h2></div>
      <div className="video-grid">{others.map((v) => <VideoCard key={v.id} video={v} />)}</div>
    </section>
  );
}
