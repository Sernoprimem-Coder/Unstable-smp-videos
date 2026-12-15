import { useCallback, useEffect, useRef, useState } from 'react';
import { Clapperboard, ExternalLink, Maximize, Minimize, Pause, PictureInPicture2, Play, RotateCcw, RotateCw, Settings, Volume1, Volume2, VolumeX, Youtube } from 'lucide-react';
import Button from '../common/Button';
import useWatchHistory from '../../hooks/useWatchHistory';
import useMiniPlayer from '../../hooks/useMiniPlayer';
import useTheater from '../../hooks/useTheater';
import useSettings from '../../hooks/useSettings';
import useT from '../../hooks/useT';
import { getWatchUrl, loadIframeApi } from '../../services/youtubeService';
import T from '../common/T';
import { SEEK_EVENT } from '../../utils/timestamps';
import '../../styles/player.css';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const store = (k, v) => { try { localStorage.setItem(`ua.player.${k}`, JSON.stringify(v)); } catch { /* ignore */ } };
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(`ua.player.${k}`)); return v ?? d; } catch { return d; } };
export const clock = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const x = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
};
const isIOS = typeof navigator !== 'undefined' && /iP(hone|ad|od)/.test(navigator.userAgent);

// Site player: the archive's own pixel-style controls on top of the YouTube video (controls hidden).
// The YouTube icon in the bar switches to YouTube's own player and back.
export default function VideoPlayer({ video, autoplay = false, start = null, seekable = false }) {
  const { playerMode } = useSettings();
  const [yt, setYt] = useState(playerMode === 'youtube');
  useEffect(() => { setYt(playerMode === 'youtube'); }, [playerMode]);
  return <Core key={`${video.id}-${yt}`} video={video} autoplay={autoplay} start={start} seekable={seekable} yt={yt} setYt={setYt} />;
}

function Core({ video, autoplay, start, seekable, yt, setYt }) {
  const t = useT();
  const hostRef = useRef(null);
  const boxRef = useRef(null);
  const barRef = useRef(null);
  const pRef = useRef(null);
  const hideTimer = useRef(null);
  const { markWatched, saveProgress, getEntry } = useWatchHistory();
  const { openMini } = useMiniPlayer();
  const { openTheater } = useTheater();
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [buf, setBuf] = useState(0);
  const [vol, setVol] = useState(() => load('vol', 100));
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(() => load('rate', 1));
  const [menu, setMenu] = useState(false);
  const [full, setFull] = useState(false);
  const [hover, setHover] = useState(null);
  const [drag, setDrag] = useState(null);
  const [idle, setIdle] = useState(false);
  const [nested, setNested] = useState(false);

  const call = (fn, ...a) => { try { return pRef.current?.[fn]?.(...a); } catch { return undefined; } };

  useEffect(() => { setNested(!!boxRef.current?.closest('.mini-player, .theater-panel')); }, []);

  useEffect(() => {
    let player; let timer; let poll; let cancelled = false;
    let isReady = false; let broken = false; let pending = null;
    const jump = (s) => { player.seekTo(s, true); player.playVideo(); };
    const onSeek = (e) => {
      if (e.detail.videoId !== video.id) return;
      boxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (broken) window.open(`${getWatchUrl(video.id)}&t=${e.detail.seconds}s`, '_blank', 'noopener');
      else if (isReady) jump(e.detail.seconds);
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
    const sync = () => {
      try {
        setCur(player.getCurrentTime() || 0); setDur(player.getDuration() || 0);
        setBuf(player.getVideoLoadedFraction?.() || 0);
      } catch { /* not ready */ }
    };
    loadIframeApi().then((YT) => {
      if (cancelled || !hostRef.current) return;
      const mount = document.createElement('div');
      hostRef.current.replaceChildren(mount);
      player = new YT.Player(mount, {
        videoId: video.id,
        host: 'https://www.youtube-nocookie.com',
        playerVars: {
          rel: 0, modestbranding: 1, playsinline: 1, autoplay: autoplay ? 1 : 0,
          controls: yt ? 1 : 0, disablekb: yt ? 0 : 1, fs: yt ? 1 : 0, iv_load_policy: 3,
          start: start != null ? Math.max(0, Math.floor(start)) : startAt > 10 ? Math.floor(startAt - 3) : 0,
        },
        events: {
          onReady: () => {
            isReady = true; pRef.current = player; setReady(true);
            player.setVolume?.(load('vol', 100)); player.setPlaybackRate?.(load('rate', 1));
            sync(); if (pending != null) jump(pending);
          },
          onStateChange: (e) => {
            clearInterval(timer); clearInterval(poll);
            const on = e.data === YT.PlayerState.PLAYING;
            setPlaying(on || e.data === YT.PlayerState.BUFFERING);
            sync();
            if (on) { timer = setInterval(tick, 5000); poll = setInterval(sync, 250); }
            else if (e.data === YT.PlayerState.ENDED) markWatched(video.id, true);
            else if (e.data === YT.PlayerState.PAUSED) tick();
          },
          onError: fail,
        },
      });
    }).catch(fail);
    return () => { window.removeEventListener(SEEK_EVENT, onSeek); cancelled = true; clearInterval(timer); clearInterval(poll); tick(); pRef.current = null; try { player?.destroy(); } catch { /* ignore */ } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.id, start, yt]);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === boxRef.current || document.webkitFullscreenElement === boxRef.current);
    document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs);
    return () => { document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('webkitfullscreenchange', onFs); };
  }, []);

  // Hide the controls a few seconds after the last move while playing.
  const wake = useCallback(() => { setIdle(false); clearTimeout(hideTimer.current); hideTimer.current = setTimeout(() => setIdle(true), 3200); }, []);
  useEffect(() => () => clearTimeout(hideTimer.current), []);

  const toggle = () => { if (!ready) return; (call('getPlayerState') === 1 ? call('pauseVideo') : call('playVideo')); };
  const skip = (d) => { const x = Math.min(Math.max(0, (call('getCurrentTime') || 0) + d), dur || 1e9); call('seekTo', x, true); setCur(x); };
  const setVolume = (v) => { setVol(v); store('vol', v); call('setVolume', v); if (v > 0 && muted) { setMuted(false); call('unMute'); } };
  const toggleMute = () => { if (muted) { call('unMute'); setMuted(false); } else { call('mute'); setMuted(true); } };
  const setSpeed = (r) => { setRate(r); store('rate', r); call('setPlaybackRate', r); setMenu(false); };
  const goFull = () => {
    const el = boxRef.current; if (!el) return;
    if (full) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
  };
  const frac = (e) => { const r = barRef.current.getBoundingClientRect(); const x = e.clientX - r.left; return Math.min(1, Math.max(0, (document.dir === 'rtl' ? r.width - x : x) / r.width)); };
  const down = (e) => { if (!dur) return; e.currentTarget.setPointerCapture?.(e.pointerId); setDrag(frac(e)); };
  const move = (e) => { if (!dur) return; const f = frac(e); setHover(f); if (drag != null) setDrag(f); };
  const up = (e) => { if (drag == null) return; const f = frac(e); setDrag(null); call('seekTo', f * dur, true); setCur(f * dur); };
  const key = (e) => {
    if (yt || e.target.closest('input')) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'k') toggle(); else if (k === 'j') skip(-10); else if (k === 'l') skip(10);
    else if (k === 'arrowleft') skip(-5); else if (k === 'arrowright') skip(5);
    else if (k === 'arrowup') setVolume(Math.min(100, vol + 10)); else if (k === 'arrowdown') setVolume(Math.max(0, vol - 10));
    else if (k === 'm') toggleMute(); else if (k === 'f' && !isIOS) goFull(); else return;
    e.preventDefault(); wake();
  };
  const openSmall = (fn) => { call('pauseVideo'); fn(video); };

  if (failed) {
    return (
      <div className="player" ref={boxRef}><div className="player-fallback">
        <p><T>This video can't be embedded here.</T></p>
        <Button variant="primary" icon={ExternalLink} href={getWatchUrl(video.id)}><T>Watch on YouTube</T></Button>
      </div></div>
    );
  }

  if (yt) {
    return (
      <div className="player px px-yt" ref={boxRef}>
        <div className="px-screen" ref={hostRef} />
        <button type="button" className="px-switch" onClick={() => setYt(false)}><Play size={14} aria-hidden="true" /> {t('Site player')}</button>
      </div>
    );
  }

  const shown = drag ?? (dur ? cur / dur : 0);
  const hide = playing && idle && !menu && drag == null;
  const VolIcon = muted || vol === 0 ? VolumeX : vol < 50 ? Volume1 : Volume2;
  const tipAt = drag ?? hover;
  return (
    <div className={`player px${full ? ' is-full' : ''}${hide ? ' hide' : ''}${nested ? ' nested' : ''}`} ref={boxRef} tabIndex={0} onKeyDown={key} onPointerMove={wake} onPointerDown={wake} onPointerLeave={() => playing && setIdle(true)}>
      <div className="px-screen" ref={hostRef} />
      <div className="px-ui">
        {!nested ? (
          <div className="px-top" role="group" aria-label={t('Player modes')}>
            <button type="button" onClick={() => openSmall(openMini)} aria-label={t('Mini player')} title={t('Mini player')}><PictureInPicture2 size={22} aria-hidden="true" /></button>
            <button type="button" onClick={() => openSmall(openTheater)} aria-label={t('Theater mode')} title={t('Theater mode')}><Clapperboard size={22} aria-hidden="true" /></button>
          </div>
        ) : <span />}
        <div className="px-bar">
          <div className="px-seek" ref={barRef} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} onPointerLeave={() => setHover(null)}
            role="slider" aria-label={t('Seek')} aria-valuemin={0} aria-valuemax={Math.floor(dur)} aria-valuenow={Math.floor(cur)} aria-valuetext={clock(cur)}>
            <i className="buf" style={{ width: `${buf * 100}%` }} />
            <i className="now" style={{ width: `${shown * 100}%` }} />
            <b className="knob" style={{ insetInlineStart: `${shown * 100}%` }} />
            {tipAt != null && dur > 0 && <span className="tip" style={{ insetInlineStart: `${tipAt * 100}%` }}>{clock(tipAt * dur)}</span>}
          </div>
          <div className="px-row">
            <button type="button" className="px-play" onClick={toggle} aria-label={playing ? t('Pause') : t('Play')}>{playing ? <Pause size={24} fill="currentColor" aria-hidden="true" /> : <Play size={24} fill="currentColor" aria-hidden="true" />}</button>
            <button type="button" className="px-b10" onClick={() => skip(-10)} aria-label={t('Back 10 seconds')}><RotateCcw size={22} aria-hidden="true" /></button>
            <button type="button" className="px-f10" onClick={() => skip(10)} aria-label={t('Forward 10 seconds')}><RotateCw size={22} aria-hidden="true" /></button>
            <button type="button" className="px-mute" onClick={toggleMute} aria-label={t('Volume')}><VolIcon size={22} aria-hidden="true" /></button>
            <input className="px-vol" type="range" min="0" max="100" value={muted ? 0 : vol} onChange={(e) => setVolume(+e.target.value)} aria-label={t('Volume')} />
            <span className="px-time">{clock(cur)} / {clock(dur)}</span>
            <span className="px-space" />
            <button type="button" className="px-yt" onClick={() => setYt(true)} aria-label={t('YouTube player')} title={t('YouTube player')}><Youtube size={22} aria-hidden="true" /></button>
            <button type="button" onClick={() => setMenu((m) => !m)} aria-label={t('Speed')} aria-expanded={menu}><Settings size={22} aria-hidden="true" /></button>
            {!isIOS && <button type="button" onClick={goFull} aria-label={t('Fullscreen')}>{full ? <Minimize size={22} aria-hidden="true" /> : <Maximize size={22} aria-hidden="true" />}</button>}
          </div>
          {menu && (
            <div className="px-menu" role="menu">
              <b>{t('Speed')}</b>
              {SPEEDS.map((s) => <button key={s} type="button" role="menuitemradio" aria-checked={rate === s} onClick={() => setSpeed(s)}>{s === 1 ? t('Normal') : `${s}x`}</button>)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
