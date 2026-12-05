import { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import Button from '../common/Button';
import useWatchHistory from '../../hooks/useWatchHistory';
import { getWatchUrl, loadIframeApi } from '../../services/youtubeService';
import T from '../common/T';
import { SEEK_EVENT } from '../../utils/timestamps';

// YouTube IFrame API player. Saves progress every 5s and marks watched at 90% or on end.
export default function VideoPlayer({ video, autoplay = false, start = null, seekable = false }) {
  const hostRef = useRef(null);
  const boxRef = useRef(null);
  const { markWatched, saveProgress, getEntry } = useWatchHistory();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let player; let timer; let cancelled = false;
    let ready = false; let broken = false; let pending = null;
    const jump = (s) => { player.seekTo(s, true); player.playVideo(); };
    const onSeek = (e) => {
      if (e.detail.videoId !== video.id) return;
      boxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (broken) window.open(`${getWatchUrl(video.id)}&t=${e.detail.seconds}s`, '_blank', 'noopener');
      else if (ready) jump(e.detail.seconds);
      else pending = e.detail.seconds;
    };
    if (seekable) window.addEventListener(SEEK_EVENT, onSeek);
    const fail = () => { broken = true; setFailed(true); };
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
          onReady: () => { ready = true; if (pending != null) jump(pending); },
          onStateChange: (e) => {
            clearInterval(timer);
            if (e.data === YT.PlayerState.PLAYING) timer = setInterval(tick, 5000);
            else if (e.data === YT.PlayerState.ENDED) markWatched(video.id, true);
            else if (e.data === YT.PlayerState.PAUSED) tick();
          },
          onError: fail,
        },
      });
    }).catch(fail);
    return () => { window.removeEventListener(SEEK_EVENT, onSeek); cancelled = true; clearInterval(timer); tick(); try { player?.destroy(); } catch { /* ignore */ } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.id, start]);

  if (failed) {
    return (
      <div className="player" ref={boxRef}><div className="player-fallback">
        <p><T>This video can't be embedded here.</T></p>
        <Button variant="primary" icon={ExternalLink} href={getWatchUrl(video.id)}><T>Watch on YouTube</T></Button>
      </div></div>
    );
  }
  return <div className="player" ref={boxRef}><div ref={hostRef} /></div>;
}
