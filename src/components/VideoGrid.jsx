import { useEffect, useState } from 'react';
import VideoCard from './VideoCard.jsx';
import Skeleton from './Skeleton.jsx';

export default function VideoGrid({ videos }) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 380);
    return () => window.clearTimeout(timer);
  }, []);

  if (loading) return <div className="video-grid" aria-label="Loading videos">{Array.from({ length: 8 }, (_, index) => <Skeleton key={index} />)}</div>;
  if (!videos.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon" aria-hidden="true">⌕</div>
        <h3>No videos found</h3>
        <p>Try another search or clear a filter to explore more of the archive.</p>
      </div>
    );
  }
  return <div className="video-grid">{videos.map((video, index) => <VideoCard key={video.id} video={video} index={index} />)}</div>;
}
