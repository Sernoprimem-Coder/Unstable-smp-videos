import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { BadgeCheck, ChevronRight, ExternalLink, MessageSquare, Clock, EyeOff, Heart, Maximize2, Minimize2, RefreshCw, ThumbsUp, User, X } from 'lucide-react';
import useT from '../../hooks/useT';
import useSettings from '../../hooks/useSettings';
import useArchive from '../../hooks/useArchive';
import CreatorAvatar from '../creators/CreatorAvatar';
import useVideoStats, { REFRESH_MS } from '../../hooks/useVideoStats';
import { buildIdentity } from '../../utils/commenterIdentity';
import { getReplies, getThreads } from '../../services/commentsService';
import { getWatchUrl } from '../../services/youtubeService';
import { ROUTES } from '../../config/routes';
import { Rich } from './VideoDetails';
import useLocalStorage from '../../hooks/useLocalStorage';
import { seekVideo } from '../../utils/timestamps';
import useHearts from '../../hooks/useHearts';
import './VideoComments.css';

const CREATOR_SCAN = 300; // how many top comments the Creator tab looks through

const MESSAGES = {
  disabled: 'Comments are turned off for this video.',
  no_key: 'Comments are not set up yet.',
  bad_key: 'The comments key was rejected. Check its restrictions.',
  quota: 'The daily comment limit was reached. Try again tomorrow.',
  failed: "Couldn't load comments.",
};

// First time written in a comment (1:23 or 1:02:03), in seconds. null when there is none.
const TIME_RE = /(?:^|[^\d:])(?:(\d{1,2}):)?([0-5]?\d):([0-5]\d)(?!\d)/;
const firstTime = (c) => { const m = TIME_RE.exec(c.text || ''); return m ? (Number(m[1] || 0) * 3600) + (Number(m[2]) * 60) + Number(m[3]) : null; };
const fromCreator = (c) => c.isOwner || c.creatorReplies?.length > 0;
const rank = (c) => (c.isOwner ? 2 : c.creatorReplies?.length ? 1 : 0);
// Refresh: update likes in place so the list doesn't jump. New comments go on top in Newest; in Top only the creator's do.
const refreshed = (old, items, order) => {
  const fresh = new Map(items.map((c) => [c.id, c]));
  const known = new Set(old.map((c) => c.id));
  const added = items.filter((c) => !known.has(c.id) && (order === 'time' || fromCreator(c)));
  return [...added, ...old.map((c) => fresh.get(c.id) || c)];
};
const unique = (list) => { const seen = new Set(); return list.filter((c) => !seen.has(c.id) && seen.add(c.id)); };

function ago(date, lang) {
  const s = (new Date(date) - Date.now()) / 1000;
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  const [unit, size] = units.find(([, n]) => Math.abs(s) >= n) || ['second', 1];
  return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(Math.round(s / size), unit);
}

const compact = (n, lang) => new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 }).format(n);

// Who a commenter is in the archive (creator or character). Built once per archive.
const identities = new WeakMap();
const identityOf = (archive) => { if (!identities.has(archive)) identities.set(archive, buildIdentity(archive)); return identities.get(archive); };


// The video creator gets the channel picture used across the app; everyone else gets their YouTube picture.
function Avatar({ c, creator, size = 40 }) {
  const [broken, setBroken] = useState(false);
  if (c.isOwner && creator) return <CreatorAvatar creator={creator} size={size} className="yt-creator-icon" />;
  if (broken || !c.icon) return <span className="yt-avatar" aria-hidden="true">{c.name.replace('@', '').charAt(0).toUpperCase()}</span>;
  return <img className="yt-avatar" src={c.icon} alt="" width="40" height="40" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
}

const Comment = memo(function Comment({ c, videoId, creator, hearts, onTime, reply = false }) {
  const t = useT();
  const { language } = useSettings();
  const archive = useArchive();
  const who = c.isOwner && creator ? { kind: 'creator', to: ROUTES.creator(creator.id) } : identityOf(archive)(c);
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const liked = !!creator && !!hearts?.has(c.id);   // the video's creator gave this comment a heart
  const hidden = !revealed && who?.kind !== 'creator'; // only creators' comments start readable
  const [replies, setReplies] = useState({ items: [], next: '', busy: false, error: false, loaded: false });
  const url = `${getWatchUrl(videoId)}&lc=${c.id}`;
  const long = c.text.length > 350 || c.text.split('\n').length > 5;

  const more = async () => {
    setReplies((r) => ({ ...r, busy: true, error: false }));
    try {
      const data = await getReplies(videoId, c.id, replies.next);
      setReplies((r) => ({ items: unique([...r.items, ...data.items]), next: data.next, busy: false, error: false, loaded: true }));
    } catch { setReplies((r) => ({ ...r, busy: false, error: true })); }
  };
  const toggle = () => {
    if (!open && !replies.loaded && !replies.busy) more();
    setOpen(!open);
  };
  const shown = open ? replies.items : c.creatorReplies || [];

  return (
    <li className={`yt-comment${c.isOwner ? ' is-owner' : ''}${who?.kind === 'creator' && !c.isOwner ? ' is-known' : ''}`}>
      <Avatar c={c} creator={creator} size={reply ? 28 : 40} />
      <div className="yt-body">
        <div className="yt-head">
          <a className="yt-name" href={c.channel || url} target="_blank" rel="noopener noreferrer" dir="auto">{c.name}</a>
          {who && (
            <Link to={who.to} className={`yt-badge is-${who.kind}`} title={t(who.kind === 'creator' ? 'Open creator page' : 'Open character page')}>
              {who.kind === 'creator' ? <BadgeCheck size={12} aria-hidden="true" /> : <User size={12} aria-hidden="true" />}
              {t(who.kind === 'creator' ? 'Creator' : 'Character')}
            </Link>
          )}
          <a className="yt-date" href={url} target="_blank" rel="noopener noreferrer">{ago(c.date, language)}{c.edited && ` (${t('edited')})`}</a>
        </div>
        {hidden ? (
          <button type="button" className="yt-spoiler" onClick={() => setRevealed(true)}>
            <span className="yt-spoiler-text" aria-hidden="true" dir="auto">{c.text}</span>
            <span className="yt-spoiler-label"><EyeOff size={14} aria-hidden="true" />{t('Tap to show')}</span>
          </button>
        ) : <p className={`yt-text${long && !full ? ' is-clamped' : ''}`} dir="auto"><Rich text={c.text} identify={identityOf(archive)} videos={archive.index.videos} currentId={videoId} onTime={onTime} /></p>}
        {long && !hidden && <button type="button" className="yt-link" onClick={() => setFull(!full)}>{t(full ? 'Show less' : 'Read more')}</button>}
        {liked && (
          <div className="yt-hearted" title={`${t('Liked by the creator')}: ${creator.name}`}>
            <span className="yt-hearted-av"><CreatorAvatar creator={creator} size={20} /><Heart size={10} fill="currentColor" aria-hidden="true" /></span>
            <span>{t('Liked by the creator')}</span>
          </div>
        )}
        <div className="yt-foot">
          <a className="yt-action" href={url} target="_blank" rel="noopener noreferrer" title={t('Like on YouTube')}>
            <ThumbsUp size={14} aria-hidden="true" />{c.likes > 0 ? compact(c.likes, language) : t('Like')}
          </a>
          <a className="yt-action" href={url} target="_blank" rel="noopener noreferrer">{t('Reply')}<ExternalLink size={12} aria-hidden="true" /></a>
          {c.replies > 0 && (
            <button type="button" className="yt-link" aria-expanded={open} onClick={toggle}>
              {t(open ? 'Hide replies' : 'Show replies')} ({compact(c.replies, language)})
            </button>
          )}
        </div>
        {shown.length > 0 && <ul className="yt-list yt-replies">{shown.map((r) => <Comment key={r.id} c={r} videoId={videoId} creator={creator} hearts={hearts} onTime={onTime} reply />)}</ul>}
        {open && replies.busy && <p className="yt-note">{t('Loading...')}</p>}
        {open && replies.error && <button type="button" className="yt-link" onClick={more}>{t('Try again')}</button>}
        {open && !replies.busy && !replies.error && replies.next && <button type="button" className="yt-link" onClick={more}>{t('More replies')}</button>}
      </div>
    </li>
  );
});

// One list of threads (Top or Newest), loaded page by page.
function useFeed(videoId, order) {
  const [state, setState] = useState({ items: [], next: '', total: 0, busy: true, error: '' });
  const live = useRef({ order, id: 0, busy: false, next: '' });

  const run = useCallback(async (mode) => {
    const ref = live.current;
    if (ref.busy && mode !== 'reset') return;
    const id = mode === 'reset' ? ++ref.id : ref.id;
    ref.busy = true;
    setState((s) => (mode === 'reset' ? { items: [], next: '', total: s.total, busy: true, error: '' } : { ...s, busy: true, error: '' }));
    try {
      const data = await getThreads(videoId, ref.order, mode === 'more' ? ref.next : '', mode === 'refresh');
      if (id !== ref.id) return;
      // Top: the creator's comments lead the first page.
      const items = mode !== 'more' && ref.order === 'relevance' ? [...data.items].sort((a, b) => rank(b) - rank(a)) : data.items;
      if (mode !== 'refresh' || !ref.next) ref.next = data.next;
      ref.busy = false;
      if (mode !== 'more') ref.at = Date.now();
      setState((s) => ({
        items: mode === 'more' ? unique([...s.items, ...items]) : mode === 'refresh' && s.items.length ? refreshed(s.items, items, ref.order) : items,
        next: ref.next,
        total: data.total,
        busy: false,
        error: '',
      }));
    } catch (e) {
      if (id !== ref.id) return;
      ref.busy = false;
      setState((s) => ({ ...s, busy: false, error: MESSAGES[e.code] ? e.code : 'failed' }));
    }
  }, [videoId]);

  useEffect(() => { live.current.order = order; live.current.next = ''; run('reset'); }, [order, run]);
  const isStale = useCallback(() => !!live.current.at && Date.now() - live.current.at > REFRESH_MS, []);
  return [state, run, isStale];
}

function Panel({ video, creator, open, onClose, tab, setTab, feed, run, isStale }) {
  const t = useT();
  const { language } = useSettings();
  const closeRef = useRef(null);
  const scrollRef = useRef(null);
  const endRef = useRef(null);
  const { items, next, total, busy, error } = feed;
  const hearts = useHearts(video.id);
  const timed = tab === 'moment';
  const list = tab === 'creator' ? items.filter(fromCreator)
    : timed ? items.filter((c) => firstTime(c) !== null).sort((a, b) => firstTime(a) - firstTime(b))
    : items;
  const scanning = (tab === 'creator' || timed) && !!next && !error && items.length < CREATOR_SCAN;
  const [wide, setWide] = useLocalStorage('ua:comments-wide', false);
  // A time in a comment: close the panel so the player is visible, then play from there.
  const jump = useCallback((s) => { onClose(); setTimeout(() => seekVideo(video.id, s), 80); }, [onClose, video.id]);

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const root = document.getElementById('root');
    const overflow = document.body.style.overflow;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.body.style.overflow = 'hidden';
    if (root) root.inert = true;
    document.addEventListener('keydown', onKey);
    const focus = setTimeout(() => closeRef.current?.focus(), 50);
    if (isStale()) run('refresh');
    const timer = setInterval(() => { if (!document.hidden) run('refresh'); }, REFRESH_MS);
    return () => {
      clearTimeout(focus);
      clearInterval(timer);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      if (root) root.inert = false;
      opener?.focus?.({ preventScroll: true });
    };
  }, [open, onClose, run, isStale]);

  // Scrolling near the end loads the next page by itself.
  useEffect(() => {
    if (!open || busy || error || !next || tab === 'creator' || tab === 'moment' || !endRef.current) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) run('more'); }, { root: scrollRef.current, rootMargin: '600px' });
    io.observe(endRef.current);
    return () => io.disconnect();
  }, [open, busy, error, next, tab, run]);

  useEffect(() => { if (open && scanning && !busy) run('more'); }, [open, scanning, busy, items.length, run]);
  useEffect(() => { scrollRef.current?.scrollTo(0, 0); }, [tab]);

  return createPortal(
    <div className={`yt-layer${open ? ' is-open' : ''}`}>
      <div className="yt-backdrop" onClick={onClose} />
      <aside className={`yt-panel${wide ? ' is-wide' : ''}`} role="dialog" aria-modal="true" aria-label={t('Comments')}>
        <header className="yt-top">
          <div className="yt-title">
            <h3>{t('Comments')}{total > 0 && <span>{total.toLocaleString(language)}</span>}</h3>
            <button type="button" className="yt-icon" aria-label={t('Refresh')} title={t('Refresh')} disabled={busy} onClick={() => run(items.length ? 'refresh' : 'reset')}><RefreshCw size={17} className={busy ? 'yt-spin' : ''} aria-hidden="true" /></button>
            <button type="button" className="yt-icon" aria-label={t(wide ? 'Shrink' : 'Expand')} title={t(wide ? 'Shrink' : 'Expand')} aria-pressed={wide} onClick={() => setWide(!wide)}>{wide ? <Minimize2 size={17} aria-hidden="true" /> : <Maximize2 size={17} aria-hidden="true" />}</button>
            <button type="button" className="yt-icon" ref={closeRef} aria-label={t('Close')} onClick={onClose}><X size={19} aria-hidden="true" /></button>
          </div>
          <div className="yt-tabs">
            {[['relevance', 'Top'], ['time', 'Newest'], ['moment', 'Timeline'], ['creator', 'Creator']].map(([value, label]) => (
              <button type="button" key={value} className="yt-tab" aria-pressed={tab === value} onClick={() => setTab(value)}>
                {value === 'creator' && <BadgeCheck size={14} aria-hidden="true" />}{value === 'moment' && <Clock size={14} aria-hidden="true" />}{t(label)}
              </button>
            ))}
          </div>
        </header>
        <div className="yt-scroll" ref={scrollRef}>
          <ul className="yt-list">{list.map((c) => <Comment key={c.id} c={c} videoId={video.id} creator={creator} hearts={hearts} onTime={jump} />)}</ul>
          {busy && !list.length && [0, 1, 2, 3, 4].map((i) => <div key={i} className="yt-skeleton" aria-hidden="true"><i /><b /></div>)}
          {busy && list.length > 0 && <p className="yt-note" role="status">{t('Loading...')}</p>}
          {error && <div className="yt-empty"><p>{t(MESSAGES[error])}</p>{error !== 'disabled' && <button type="button" className="yt-tab" onClick={() => run(items.length ? 'more' : 'reset')}>{t('Try again')}</button>}</div>}
          {!busy && !error && !list.length && !scanning && <p className="yt-empty">{t(tab === 'creator' ? 'No creator comments found in the top comments.' : timed ? 'No comments with a time in the video were found.' : 'No comments yet.')}</p>}
          <div ref={endRef} />
        </div>
        <footer className="yt-bottom">
          <a className="yt-write" href={getWatchUrl(video.id)} target="_blank" rel="noopener noreferrer">{t('Write a comment on YouTube')}<ExternalLink size={14} aria-hidden="true" /></a>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}

// The button on the video page. Comments are fetched quietly as soon as the page is idle, so the panel opens instantly.
function Comments({ video }) {
  const t = useT();
  const { language } = useSettings();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const idle = window.requestIdleCallback;
    const id = idle ? idle(() => setReady(true), { timeout: 1200 }) : setTimeout(() => setReady(true), 500);
    return () => (idle ? window.cancelIdleCallback(id) : clearTimeout(id));
  }, []);

  if (!ready) return <OpenButton t={t} language={language} onClick={() => setReady(true)} />;
  return <Loaded video={video} />;
}

function OpenButton({ t, language, total = 0, preview, creator, onClick }) {
  return (
    <button type="button" className="yt-open" aria-haspopup="dialog" onClick={onClick}>
      <span className="yt-open-icon"><MessageSquare size={20} aria-hidden="true" /></span>
      <span className="yt-open-main">
        <strong>{t('Comments')}{total > 0 && <em>{compact(total, language)}</em>}</strong>
        <span className="yt-open-preview">
          {preview ? <><Avatar key={preview.id} c={preview} creator={creator} size={20} />{preview.isOwner && <BadgeCheck size={14} aria-label={t('Video creator')} />}<span dir="auto">{preview.isOwner ? preview.text : t('Open comments')}</span></> : t('Open comments')}
        </span>
      </span>
      <ChevronRight size={20} className="yt-chevron" aria-hidden="true" />
    </button>
  );
}

function Loaded({ video }) {
  const t = useT();
  const { language } = useSettings();
  const [tab, setTab] = useState('relevance');
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [feed, run, isStale] = useFeed(video.id, tab === 'time' ? 'time' : 'relevance');
  const [preview, setPreview] = useState(null);
  const close = useCallback(() => setOpen(false), []);
  const creator = useArchive().index.creators[video.creatorId];
  const stats = useVideoStats(video.id);

  useEffect(() => { if (tab === 'relevance' && feed.items[0]) setPreview(feed.items[0]); }, [tab, feed.items]);
  // The panel stays mounted after the first open, so it keeps its place when reopened.
  useEffect(() => {
    if (!mounted) return undefined;
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, [mounted]);

  return (
    <>
      <OpenButton t={t} language={language} total={stats.total || feed.total} preview={preview} creator={creator} onClick={() => (mounted ? setOpen(true) : setMounted(true))} />
      {mounted && <Panel video={video} creator={creator} open={open} onClose={close} tab={tab} setTab={setTab} feed={feed} run={run} isStale={isStale} />}
    </>
  );
}

// key: a fresh button and panel for every video.
export default function VideoComments({ video }) {
  return <Comments key={video.id} video={video} />;
}
