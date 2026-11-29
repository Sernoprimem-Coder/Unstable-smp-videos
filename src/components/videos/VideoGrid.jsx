import { useEffect, useState } from 'react';
import VideoCard from './VideoCard';
import Button from '../common/Button';
import { APP_CONFIG } from '../../app/AppConfig';

// Renders a page of cards at a time so large archives stay fast.
export default function VideoGrid({ videos, layout = 'grid', pageSize = APP_CONFIG.pageSize }) {
  const [visible, setVisible] = useState(pageSize);
  useEffect(() => { setVisible(pageSize); }, [videos, pageSize]);
  return (
    <>
      <div className={`video-grid${layout === 'list' ? ' is-list' : ''}`}>
        {videos.slice(0, visible).map((v) => <VideoCard key={v.id} video={v} />)}
      </div>
      {visible < videos.length && (
        <div className="row" style={{ justifyContent: 'center', marginTop: 24 }}>
          <Button onClick={() => setVisible((n) => n + pageSize)}>Show more ({videos.length - visible} left)</Button>
        </div>
      )}
    </>
  );
}
