import { useEffect, useRef, useState } from 'react';
import VideoCard from './VideoCard';
import Button from '../common/Button';
import { APP_CONFIG } from '../../app/AppConfig';

// Renders a page of cards at a time so large archives stay fast.
export default function VideoGrid({ videos, layout = 'grid', pageSize = APP_CONFIG.pageSize }) {
  const [visible, setVisible] = useState(pageSize);
  // Go back to the first page only when the list really changes (a filter or search dropped videos). Fresh views or live data
  // hand us a new array with the same videos, and that used to undo "Show more" a few seconds after pressing it.
  const before = useRef(videos);
  useEffect(() => {
    const now = new Set(videos.map((v) => v.id));
    if (before.current.some((v) => !now.has(v.id))) setVisible(pageSize);
    before.current = videos;
  }, [videos, pageSize]);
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
