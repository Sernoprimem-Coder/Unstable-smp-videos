import { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import Button from '../common/Button';
import useWatchHistory from '../../hooks/useWatchHistory';
import { getWatchUrl, loadIframeApi } from '../../services/youtubeService';
import T from '../common/T';

// YouTube IFrame API player. Saves progress every 5s and marks watched at 90% or on end.
export default function VideoPlayer({ video, autoplay = false, start = null }) {
  const hostRef = useRef(null);
  const { markWatched, saveProgress, getEntry } = useWatchHistory();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let player; let timer; let cancelled = false;
    setFailed(false);
    const startAt = getEntry(video.id)?.progress || 0;
    const tick = () => {
      try {
        const d = player.getDuration();
        if (d > 0) saveProgress(video.id, player.getCurrentTime(), d);
      } catch { /* player not ready */ }
    };
    loadIframeApi().then((YT) => {
      if (cancelled || !hostRef.current) return;
      const mount = document.createElement('div');
      hostRef.current.replaceChildren(mount);
      player = new YT.Player(mount, {
        videoId: video.id,
        host: 'https://www.youtube-nocookie.com',
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, autoplay: autoplay ? 1 : 0, start: start != null ? Math.max(0, Math.floor(start)) : startAt > 10 ? Math.floor(startAt - 3) : 0 },
        events: {
          onStateChange: (e) => {
            clearInterval(timer);
            if (e.data === YT.PlayerState.PLAYING) timer = setInterval(tick, 5000);
            else if (e.data === YT.PlayerState.ENDED) markWatched(video.id, true);
            else if (e.data === YT.PlayerState.PAUSED) tick();
          },
          onError: () => setFailed(true),
        },
      });
    }).catch(() => setFailed(true));
    return () => { cancelled = true; clearInterval(timer); tick(); try { player?.destroy(); } catch { /* ignore */ } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.id, start]);

  if (failed) {
    return (
      <div className="player"><div className="player-fallback">
        <p><T>This video can't be embedded here.</T></p>
        <Button variant="primary" icon={ExternalLink} href={getWatchUrl(video.id)}><T>Watch on YouTube</T></Button>
      </div></div>
    );
  }
  return <div className="player"><div ref={hostRef} /></div>;
}
