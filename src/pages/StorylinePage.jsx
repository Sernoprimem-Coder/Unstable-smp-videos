import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Info, Maximize2, Minus, Play, Plus, Search, Settings2, X } from 'lucide-react';
import CreatorAvatar from '../components/creators/CreatorAvatar';
import Thumbnail from '../components/common/Thumbnail';
import useArchive from '../hooks/useArchive';
import useT from '../hooks/useT';
import useSettings from '../hooks/useSettings';
import useDuration from '../hooks/useDuration';
import useWikiInfo, { wikiUrl } from '../hooks/useWikiInfo';
import useWatchHistory from '../hooks/useWatchHistory';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { formatDuration, parseDuration } from '../utils/formatDuration';
import { formatDate } from '../utils/formatDate';
import { ROUTES } from '../config/routes';
import wikiN from '../data/wikiEpisodes.json';
import wikiEvents from '../data/wikiEvents.json';
import faceOf from '../data/storyFaces';
import wikiMajors from '../data/wikiMajors.json';
import '../styles/storyline.css';

// ---- the map's own coordinates (px at 100% zoom). Episodes run left to right, one column each; every creator has a line.
const COL = 150, CW = 288, CH = 232, GAP = 70, TOP = 150, LEFT = 720, RAIL = 84;
const LANE_H = 2 * (CH + GAP) + 30;
const MAXS = 2.2;
const ARC_COLORS = ['#e0a458', '#4fc3a1', '#e0604f', '#6aa6ff', '#b47cff', '#e56fb4', '#9bc84d', '#4cc9e0'];
const LANE_COLORS = ['#b47cff', '#4fc3a1', '#e0a458', '#e0604f', '#6aa6ff', '#e56fb4'];
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const primary = (v) => (v.arcIds && v.arcIds[0]) || '';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const nToId = Object.fromEntries(Object.entries(wikiN).map(([id, n]) => [n, id]));
const OPTS = 'ua:sl:v1';
const readOpts = () => { const d = { order: 'story', keyOnly: false, events: true, majors: true, beams: true }; try { return { ...d, ...JSON.parse(localStorage.getItem(OPTS)) }; } catch { return d; } };
const TIER = { major: 'Major event', key: 'Highlight', notable: 'Notable event', minor: 'Minor event' };
const TIER_DEF = { major: 'A great battle where several storylines meet.', key: "A storyline's biggest twist: a reveal, a death, an exile or a crowning.", notable: 'A turning point in one storyline.', minor: 'A smaller moment that is worth knowing.' };
const epLabel = (n) => (Number.isInteger(n) ? `E${String(n).padStart(3, '0')}` : 'EXTRA');

// ---------------------------------------------------------------- an episode's panel: wiki information, watch here / on YouTube, previous / next on the creator's line
function EpisodePanel({ v, archive, arcColor, n, mine, onGo, onClose, onFocusArc, popRef }) {
  const t = useT();
  const { language } = useSettings();
  const sec = useDuration(v);
  const wiki = useWikiInfo(v, Number.isInteger(n) ? n : null);
  const k = mine.findIndex((x) => x.id === v.id);
  const prev = mine[k - 1]; const next = mine[k + 1];
  const arc = archive.index.arcs[primary(v)];
  const sum = archive.index.summaries[v.summaryId];
  const own = (language === 'ar' && sum?.summaryAr) || sum?.summary || '';
  const who = archive.index.creators[v.creatorId]?.name || '';
  return (
    <div className="sl-pop" ref={popRef} role="dialog" aria-label={v.title} style={{ '--ac': (arc && arcColor[arc.id]) || '#8f86a8' }}>
      <i className="sl-pop-arrow" aria-hidden="true" />
      <div className="sl-pop-top">
        <b className="sl-ep-badge">{epLabel(n)}</b>
        <h2 className="spoiler-item">{v.title}</h2>
        <button type="button" className="sl-x" onClick={onClose} aria-label={t('Close')}><X size={18} /></button>
      </div>
      <p className="sl-meta">{who} • {formatDate(v.uploadDate)}{sec ? ` • ${formatDuration(sec)}` : ''}{arc && <> • <button type="button" className="sl-arc-link" onClick={() => onFocusArc(arc.id)}>{arc.title}</button></>}</p>
      <div className="sl-pop-body">
        {own && <p className="sl-sum spoiler-item">{own}</p>}
        {wiki.status === 'ok' && wiki.plot && <p className="sl-sum plot spoiler-item">{wiki.plot}</p>}
        {wiki.status === 'loading' && !own && <p className="sl-sum sl-wait">{t('Loading from the wiki…')}</p>}
        <small className="sl-src">{t('Source: Unstable Universe Wiki (CC BY-SA 3.0)')} · <a href={wikiUrl(v.title)} target="_blank" rel="noopener noreferrer">{t('Read the full page')}</a></small>
      </div>
      <div className="sl-acts">
        <Link to={ROUTES.video(v.id)} className="sl-watch"><Play size={16} />{t('Watch here')}</Link>
        <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`} target="_blank" rel="noopener noreferrer" className="sl-yt">{t('Watch on YouTube')}</a>
      </div>
      <div className="sl-pop-nav">
        <button type="button" disabled={!prev} onClick={() => prev && onGo(prev.id)}><ChevronLeft size={16} />{t('Previous')}</button>
        <span>{who}{t("'s line")}</span>
        <button type="button" disabled={!next} onClick={() => next && onGo(next.id)}>{t('Next')}<ChevronRight size={16} /></button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- an event's panel: tier, who, what happened, the episodes it is in
function EventPanel({ ev, vids, num, prev, next, onGoEv, onGoEp, onClose, popRef }) {
  const t = useT();
  const [info, setInfo] = useState(false);
  return (
    <div className="sl-pop sl-evpop" ref={popRef} role="dialog" aria-label={ev.name} data-tier={ev.tier}>
      <i className="sl-pop-arrow" aria-hidden="true" />
      <div className="sl-pop-top">
        <b className={`sl-ep-badge tier-${ev.tier}`}>{ev.tier === 'major' ? <i className="sl-dia" /> : `#${ev.num}`}</b>
        <h2 className="spoiler-item">{ev.name}</h2>
        <button type="button" className="sl-x" onClick={onClose} aria-label={t('Close')}><X size={18} /></button>
      </div>
      <button type="button" className="sl-tier" aria-expanded={info} onClick={() => setInfo((x) => !x)}><i className={`sl-glyph ${ev.tier}`} aria-hidden="true" /><b>{t(TIER[ev.tier])}</b><Info size={15} aria-hidden="true" /></button>
      {info && <p className="sl-tierdef">{t(TIER_DEF[ev.tier])}</p>}
      <p className="sl-meta">{ev.protags.join(', ')}</p>
      <div className="sl-pop-body">
        <p className="sl-sum spoiler-item">{ev.desc || ev.short}</p>
        {vids.length > 0 && <ul className="sl-eps">{vids.map((v) => <li key={v.id}><button type="button" onClick={() => onGoEp(v.id)}><b>{epLabel(num[v.id])}</b> • {v.title}<Play size={14} aria-hidden="true" /></button></li>)}</ul>}
        <small className="sl-src">{t('Source: Unstable Universe Wiki (CC BY-SA 3.0)')}</small>
      </div>
      <div className="sl-pop-nav">
        <button type="button" disabled={!prev} onClick={() => prev && onGoEv(prev)}><ChevronLeft size={16} />{t('Previous')}</button>
        <span>{ev.tier === 'major' ? t('Major events') : t('Events')}</span>
        <button type="button" disabled={!next} onClick={() => next && onGoEv(next)}>{t('Next')}<ChevronRight size={16} /></button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the arc picker: the app's own menu instead of the browser's <select>
function ArcPicker({ arcs, arcColor, counts, value, onChange, t }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); };
  }, [open]);
  const cur = arcs.find((a) => a.id === value);
  const pick = (id) => { onChange(id); setOpen(false); };
  return (
    <div className="sl-picker" ref={box}>
      <button type="button" className={`sl-pill${value ? ' on' : ''}`} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {cur ? <i className="dot" style={{ background: arcColor[cur.id] }} /> : null}<span>{cur ? cur.title : t('All arcs')}</span><ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <ul className="sl-menu" role="listbox" aria-label={t('Arc')}>
          <li><button type="button" role="option" aria-selected={!value} onClick={() => pick('')}><i className="dot all" />{t('All arcs')}{!value && <Check size={15} />}</button></li>
          {arcs.map((a) => (
            <li key={a.id}><button type="button" role="option" aria-selected={value === a.id} onClick={() => pick(a.id)}><i className="dot" style={{ color: arcColor[a.id] }} /><span className="nm" style={{ color: arcColor[a.id] }}>{a.title}</span><em>{counts[a.id] || 0}</em>{value === a.id && <Check size={15} />}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Settings({ opts, set, t }) {
  const [open, setOpen] = useState(false); const box = useRef(null);
  useEffect(() => { if (!open) return undefined; const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); }; document.addEventListener('pointerdown', away); return () => document.removeEventListener('pointerdown', away); }, [open]);
  const sw = (k, label) => <button type="button" role="switch" aria-checked={!!opts[k]} onClick={() => set({ [k]: !opts[k] })}><span>{t(label)}</span><i className="sw" /></button>;
  return (
    <div className="sl-picker" ref={box}>
      <button type="button" className={`sl-pill icon${open ? ' on' : ''}`} aria-label={t('Settings')} aria-expanded={open} onClick={() => setOpen((o) => !o)}><Settings2 size={18} /></button>
      {open && (
        <div className="sl-menu sl-set">
          <div className="seg">{[['story', 'Story order'], ['release', 'Release order']].map(([k, l]) => <button key={k} type="button" className={opts.order === k ? 'on' : ''} onClick={() => set({ order: k })}>{t(l)}</button>)}</div>
          {sw('keyOnly', 'Key arcs only')}{sw('events', 'Event marks')}{sw('majors', 'Major events')}{sw('beams', 'Beams')}
          <button type="button" onClick={() => { try { localStorage.removeItem('ua:seen:v1'); } catch { /* no storage */ } window.location.reload(); }}><span>{t('Replay opening animation')}</span></button>
        </div>
      )}
    </div>
  );
}

export default function StorylinePage() {
  const archive = useArchive();
  const t = useT();
  const { isWatched } = useWatchHistory();
  useDocumentTitle('Storyline');
  const { creators, videos, arcs, index } = archive;

  const [opts, setOpts] = useState(readOpts);
  const { order, keyOnly } = opts;
  const change = (p) => { setSel(''); setOpts((o) => { const n = { ...o, ...p }; try { localStorage.setItem(OPTS, JSON.stringify(n)); } catch { /* no storage */ } return n; }); };
  const [arcId, setArcId] = useState('');
  const [query, setQuery] = useState('');
  const [sel, setSel] = useState('');
  const [keyOpen, setKeyOpen] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const dockRow = useRef(null); const markRef = useRef({});
  const [lod, setLod] = useState({ lo: false, xs: false, hi: false, pct: 100, l: 0, w: 1 });

  const arcColor = useMemo(() => Object.fromEntries(arcs.map((a, i) => [a.id, ARC_COLORS[i % ARC_COLORS.length]])), [arcs]);
  const laneColor = useMemo(() => Object.fromEntries(creators.map((c, i) => [c.id, LANE_COLORS[i % LANE_COLORS.length]])), [creators]);
  const arcCount = useMemo(() => { const m = {}; videos.forEach((v) => (v.arcIds || []).forEach((a) => { m[a] = (m[a] || 0) + 1; })); return m; }, [videos]);
  const keyArcs = useMemo(() => new Set(arcs.filter((a) => a.featured || (arcCount[a.id] || 0) >= 5).map((a) => a.id)), [arcs, arcCount]);

  // Episode numbers come from the Unstable Universe Wiki (matched by YouTube id); newer episodes follow in upload order.
  const num = useMemo(() => {
    const m = { ...wikiN }; let nx = Math.max(...Object.values(wikiN)) + 1;
    const rest = videos.filter((v) => m[v.id] == null).sort((a, b) => cmp(String(a.uploadDate), String(b.uploadDate)) || cmp(a.id, b.id));
    rest.filter((v) => !/^Unstable SMP: Full .* ARC$/i.test(v.title)).forEach((v) => { m[v.id] = nx++; });
    rest.filter((v) => m[v.id] == null).forEach((v) => { // a compilation sits right after the last episode before its date
      const before = videos.filter((x) => m[x.id] != null && Number.isInteger(m[x.id]) && String(x.uploadDate) <= String(v.uploadDate));
      m[v.id] = (before.length ? Math.max(...before.map((x) => m[x.id])) : 0) + 0.5;
    });
    return m;
  }, [videos]);

  const list = useMemo(() => {
    let l = [...videos];
    if (order === 'story') l.sort((a, b) => num[a.id] - num[b.id]);
    else l.sort((a, b) => cmp(String(a.uploadDate), String(b.uploadDate)) || num[a.id] - num[b.id]);
    if (keyOnly) l = l.filter((v) => keyArcs.has(primary(v)));
    return l;
  }, [videos, order, num, keyOnly, keyArcs]);
  const pos = useMemo(() => Object.fromEntries(list.map((v, i) => [v.id, i])), [list]);
  const room = useMemo(() => {
    const out = {}; const byId = Object.fromEntries(list.map((v) => [v.id, v]));
    wikiEvents.forEach((ev) => {
      const vids = ev.eps.map((n) => byId[nToId[n]]).filter(Boolean); const done = new Set();
      ev.protags.forEach((pn) => {
        const cr = creators.find((c) => { const a = c.name.toLowerCase(); const b = String(pn).toLowerCase(); return a.includes(b) || b.includes(a); }); if (!cr || done.has(cr.id)) return; done.add(cr.id);
        const mine = vids.filter((v) => v.creatorId === cr.id); const base = (mine.length ? mine : vids).slice().sort((a, b) => num[a.id] - num[b.id])[0];
        if (base) { out[base.id] = out[base.id] || {}; out[base.id][cr.id] = (out[base.id][cr.id] || 0) + 1; }
      });
    });
    return out;
  }, [list, creators, num]);
  const xs = useMemo(() => {
    const out = []; const count = {}; const side = {}; const lane = {}; const free = {};
    list.forEach((v, i) => { const c = v.creatorId; const k = count[c] || 0; count[c] = k + 1; const s = `${c}:${k % 2}`;
      const x = Math.max(i ? out[i - 1] + 44 : LEFT, (side[s] ?? -1e9) + CW + 16, (lane[c] ?? -1e9) + 90, free[c] ?? -1e9, ...Object.keys(room[v.id] || {}).map((o) => free[o] ?? -1e9)); out.push(x); side[s] = x; lane[c] = x;
      free[c] = x + 48; Object.entries(room[v.id] || {}).forEach(([o, n]) => { free[o] = x + 48 + n * 38; }); });
    return out;
  }, [list, room]);
  const WORLD_W = (xs[xs.length - 1] || LEFT) + CW;
  const WORLD_H = TOP * 2 + creators.length * LANE_H;
  const laneY = (k) => TOP + k * LANE_H + LANE_H / 2;
  const cx = (i) => xs[i] ?? LEFT;
  const vidById = useMemo(() => Object.fromEntries(videos.map((v) => [v.id, v])), [videos]);
  const laneOf = (name) => creators.findIndex((c) => { const a = c.name.toLowerCase(); const b = String(name).toLowerCase(); return a.includes(b) || b.includes(a); });
  // events: each sits on the line of every protagonist it involves, beside that protagonist's first episode in it
  const marks = useMemo(() => {
    const out = []; const at = {};
    wikiEvents.forEach((ev) => {
      const vids = ev.eps.map((n) => vidById[nToId[n]]).filter(Boolean); const done = new Set();
      ev.protags.forEach((pn) => {
        const k = laneOf(pn); if (k < 0 || done.has(k)) return; done.add(k);
        const mine = vids.filter((v) => v.creatorId === creators[k].id && pos[v.id] != null);
        const base = (mine.length ? mine : vids.filter((v) => pos[v.id] != null)).sort((a, b) => num[a.id] - num[b.id])[0]; if (!base) return;
        const i = pos[base.id]; const key = `${k}:${i}`; const j = at[key] = (at[key] || 0) + 1; const slot = j - 1;
        out.push({ ev, k, i, vids, x: cx(i) + 42 + slot * 38 });
      });
    });
    return out;
  }, [vidById, creators, pos, num, xs]); // eslint-disable-line react-hooks/exhaustive-deps
  const evList = useMemo(() => [...new Map([...marks].sort((a, b) => a.ev.num - b.ev.num).map((m) => [m.ev.num, m])).values()], [marks]);

  const segments = useMemo(() => { const out = []; list.forEach((v, i) => { const id = primary(v); const last = out[out.length - 1]; if (last && last.id === id) last.len += 1; else out.push({ id, start: i, len: 1 }); }); return out; }, [list]);
  const inFocus = (v) => !arcId || (v.arcIds || []).includes(arcId);
  const q = query.trim().toLowerCase();
  const matches = useMemo(() => (q ? new Set(list.filter((v) => `${v.title} ${index.creators[v.creatorId]?.name || ''} ${epLabel(num[v.id])}`.toLowerCase().includes(q)).map((v) => v.id)) : null), [q, list, index, num]);

  // ------------------------------------------------------------ the camera (map pan and zoom; moved directly in the DOM, never through React state)
  const stageRef = useRef(null); const canvasRef = useRef(null); const popRef = useRef(null); const railRef = useRef([]);
  const cam = useRef({ s: 0.3, tx: RAIL, ty: 0 }); const size = useRef({ w: 1000, h: 600 }); const anim = useRef(0); const settleT = useRef(0);
  const worldRef = useRef({ w: WORLD_W, h: WORLD_H }); worldRef.current = { w: WORLD_W, h: WORLD_H };
  const selRef = useRef(sel); selRef.current = sel;
  const reduced = useMemo(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  const minS = () => Math.min((size.current.w - RAIL - 8) / worldRef.current.w, size.current.h / worldRef.current.h);
  const fitS = () => size.current.h / worldRef.current.h;
  const bound = (s, tx, ty) => {
    const { w, h } = size.current; const W = worldRef.current;
    s = clamp(s, minS(), MAXS);
    const cw = W.w * s, ch = W.h * s;
    tx = cw <= w - RAIL ? RAIL + (w - RAIL - cw) / 2 : clamp(tx, w - cw - 60, RAIL);
    ty = ch <= h ? (h - ch) / 2 : clamp(ty, h - ch - 40, 40);
    return { s, tx, ty };
  };
  const place = useCallback(() => {
    const c = cam.current; const { w, h } = size.current;
    if (canvasRef.current) canvasRef.current.style.willChange = 'transform';
    if (canvasRef.current) canvasRef.current.style.transform = `translate3d(${c.tx}px,${c.ty}px,0) scale(${c.s})`;
    { // faces never sit on each other: beside its line, or a small arrow chip stacked at the top / bottom when the line is off screen
      const els = railRef.current; const sys = els.map((_, k) => c.ty + laneY(k) * c.s);
      const top = 64, low = h - 130, step = 36; const nUp = sys.filter((y) => y < top).length; const nDown = sys.filter((y) => y > low).length;
      const gap = LANE_H * c.s; const size = clamp(gap * 0.55, 18, 48); let u = 0, d = 0, last = -1e9;
      els.forEach((el, k) => {
        if (!el) return; const sy = sys[k]; const up = sy < top, down = sy > low;
        const y = up ? top + (u++) * step : down ? low - (nDown - 1 - d++) * step : clamp(sy - size / 2, top + nUp * step, low - nDown * step);
        const at = up || down ? y : Math.max(y, last + size + 12); if (!up && !down) last = at; // zoomed far out the lines sit closer than the faces
        el.style.transform = `translateY(${at.toFixed(1)}px)`; el.style.setProperty('--fs', `${size.toFixed(0)}px`);
        el.classList.toggle('chip', up || down); el.classList.toggle('up', up); el.classList.toggle('down', down); el.classList.toggle('tight', gap < 90);
      });
    }
    const p = popRef.current; const id = selRef.current;
    if (p && id) { // the panel: beside its card (or event mark) with an arrow (a bottom sheet on phones)
      let x0, x1, y0, y1;
      if (id.includes(':')) { const m = markRef.current[id.startsWith('mj:') ? id : id.slice(3)]; if (!m) return; const r = Math.max(13 * c.s, 13); x0 = c.tx + m.x * c.s - r; x1 = x0 + 2 * r; y0 = c.ty + m.y * c.s - r; y1 = y0 + 2 * r; }
      else {
        const i = pos[id]; const v = list[i]; const lane = creators.findIndex((cr) => cr.id === v.creatorId);
        const side = mineIdx(v);
        const top = side % 2 === 0 ? laneY(lane) - GAP - CH : laneY(lane) + GAP;
        x0 = c.tx + (cx(i) - CW / 2) * c.s; x1 = x0 + CW * c.s; y0 = c.ty + top * c.s; y1 = y0 + CH * c.s;
      }
      if (w < 700) { p.style.transform = ''; p.dataset.side = 'sheet'; return; }
      const pw = p.offsetWidth, ph = p.offsetHeight, g = 18;
      const right = x1 + g + pw <= w - 8;
      const px = right ? x1 + g : Math.max(8, x0 - g - pw); const py = clamp((y0 + y1) / 2 - ph / 2, 64, h - ph - 8);
      p.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; p.dataset.side = right ? 'right' : 'left';
      const ar = p.firstElementChild; if (ar) ar.style.top = `${clamp((y0 + y1) / 2 - py - 8, 14, ph - 30)}px`;
    }
  }, [list, pos, creators]); // eslint-disable-line react-hooks/exhaustive-deps
  const mineIdx = (v) => list.filter((x) => x.creatorId === v.creatorId).findIndex((x) => x.id === v.id);

  const settle = useCallback(() => {
    clearTimeout(settleT.current);
    settleT.current = setTimeout(() => {
      const c = cam.current; const { w } = size.current; const W = worldRef.current;
      if (canvasRef.current) canvasRef.current.style.willChange = 'auto';
      setLod({ lo: c.s < 0.4, xs: c.s < 0.22, hi: c.s > 1.15, pct: Math.round((c.s / fitS()) * 100), l: clamp(-c.tx / c.s / W.w, 0, 1), w: clamp(w / c.s / W.w, 0, 1) });
    }, 110);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const set = useCallback((s, tx, ty) => { cam.current = bound(s, tx, ty); place(); settle(); }, [place, settle]); // eslint-disable-line react-hooks/exhaustive-deps
  const flyTo = useCallback((s, tx, ty, ms = 480) => {
    cancelAnimationFrame(anim.current);
    const a = { ...cam.current }; const b = bound(s, tx, ty); const t0 = performance.now(); const d = reduced ? 0 : ms;
    const step = (now) => {
      const u = d ? Math.min(1, (now - t0) / d) : 1; const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const ss = a.s * Math.pow(b.s / a.s, e);
      cam.current = { s: ss, tx: a.tx + (b.tx - a.tx) * e, ty: a.ty + (b.ty - a.ty) * e }; place(); settle();
      if (u < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  }, [place, settle, reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  const zoomAt = (f, px, py) => { cancelAnimationFrame(anim.current); const c = cam.current; const s = clamp(c.s * f, minS(), MAXS); const k = s / c.s; set(s, px - (px - c.tx) * k, py - (py - c.ty) * k); };
  const fit = () => { setSel(''); flyTo(minS(), RAIL, 0); };
  const centreOn = (wx, wy, s = Math.max(cam.current.s, 0.75), ox = 0.5) => { const { w, h } = size.current; flyTo(s, w * ox - wx * s, h / 2 - wy * s); };

  // the stage fills the screen under the header: scroll past any banner above it
  useEffect(() => { const align = () => { const el = stageRef.current; if (!el) return; const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64; window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - hh), behavior: 'auto' }); }; align(); const a = setTimeout(align, 120); const b = setTimeout(align, 700); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
  // size + first view
  useLayoutEffect(() => {
    const el = stageRef.current; if (!el) return undefined;
    const measure = () => { const r = el.getBoundingClientRect(); const first = !size.current.ok; size.current = { w: r.width, h: r.height, ok: true }; if (first) { const s = fitS(); cam.current = bound(s, RAIL, 0); place(); settle(); } else set(cam.current.s, cam.current.tx, cam.current.ty); };
    measure(); const ro = new ResizeObserver(measure); ro.observe(el); return () => ro.disconnect();
  }, [list.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { place(); const p = popRef.current; if (!p || typeof ResizeObserver === 'undefined') return undefined; const ro = new ResizeObserver(() => place()); ro.observe(p); return () => ro.disconnect(); }, [sel, place]);
  useEffect(() => {
    const el = stageRef.current; if (!el) return undefined;
    const wheel = (e) => { if (e.target.closest('.sl-pop, .sl-menu')) return; e.preventDefault(); const r = el.getBoundingClientRect(); const dy = e.deltaY * (e.deltaMode === 1 ? 16 : 1); if (e.shiftKey && !e.ctrlKey) { const c = cam.current; set(c.s, c.tx - dy, c.ty); } else zoomAt(Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX - r.left, e.clientY - r.top); };
    el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // pointers: drag to pan (mouse, finger), two fingers to zoom
  const ptrs = useRef(new Map()); const drag = useRef(null); const pinch = useRef(null); const moved = useRef(false); const fling = useRef(0);
  const onDown = (e) => {
    if (e.target.closest('.sl-pop, .sl-ui, .sl-menu, .sl-dock')) return;
    cancelAnimationFrame(anim.current); cancelAnimationFrame(fling.current);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved.current = false;
    if (ptrs.current.size === 1) { const c = cam.current; drag.current = { x: e.clientX, y: e.clientY, tx: c.tx, ty: c.ty, hist: [] }; }
    else if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: cam.current.s }; drag.current = null; }
  };
  const onMove = (e) => {
    if (!ptrs.current.has(e.pointerId)) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = stageRef.current.getBoundingClientRect();
    if (ptrs.current.size >= 2 && pinch.current) {
      const [a, b] = [...ptrs.current.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); moved.current = true;
      const c = cam.current; const s = clamp(pinch.current.s * d / pinch.current.d, minS(), MAXS); const k = s / c.s; const px = (a.x + b.x) / 2 - r.left, py = (a.y + b.y) / 2 - r.top;
      set(s, px - (px - c.tx) * k, py - (py - c.ty) * k);
    } else if (drag.current) {
      const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y;
      if (!moved.current && Math.hypot(dx, dy) > 6) { moved.current = true; try { stageRef.current.setPointerCapture(e.pointerId); } catch { /* ignore */ } }
      if (moved.current) { set(cam.current.s, drag.current.tx + dx, drag.current.ty + dy); drag.current.hist.push({ t: performance.now(), x: e.clientX, y: e.clientY }); if (drag.current.hist.length > 5) drag.current.hist.shift(); }
    }
  };
  const onUp = (e) => {
    ptrs.current.delete(e.pointerId); if (ptrs.current.size < 2) pinch.current = null;
    const d = drag.current; drag.current = null;
    if (d && moved.current && !reduced && d.hist.length > 1 && ptrs.current.size === 0) { // a little momentum
      const a = d.hist[0]; const b = d.hist[d.hist.length - 1]; const dt = b.t - a.t;
      if (dt > 0 && performance.now() - b.t < 80) { let vx = (b.x - a.x) / dt * 16, vy = (b.y - a.y) / dt * 16;
        const step = () => { vx *= 0.93; vy *= 0.93; if (Math.hypot(vx, vy) < 0.4) return; const c = cam.current; set(c.s, c.tx + vx, c.ty + vy); fling.current = requestAnimationFrame(step); }; fling.current = requestAnimationFrame(step); }
    }
  };
  const onClickCapture = (e) => {
    if (moved.current) { e.stopPropagation(); e.preventDefault(); moved.current = false; return; }
    if (selRef.current && !e.target.closest('.sl-card, .sl-node, .sl-ev, .sl-major, .sl-pop, .sl-ui, .sl-menu, .sl-dock')) setSel('');
  };

  // selecting
  const go = (id) => { if (id === selRef.current) { setSel(''); return; } setSel(id); const i = pos[id]; const v = list[i]; if (!v) return; const lane = creators.findIndex((cr) => cr.id === v.creatorId); const narrow = size.current.w < 700; centreOn(cx(i), laneY(lane), Math.max(cam.current.s, narrow ? 0.7 : 0.8), narrow ? 0.5 : 0.36); };
  const focusArc = (id) => {
    setArcId(id); if (!id) return;
    const hit = list.map((v, i) => ((v.arcIds || []).includes(id) ? [i, creators.findIndex((cr) => cr.id === v.creatorId)] : null)).filter(Boolean); if (!hit.length) return;
    const xs = hit.map((h) => h[0]); const ls = hit.map((h) => h[1]);
    const x0 = cx(Math.min(...xs)) - CW, x1 = cx(Math.max(...xs)) + CW; const l0 = Math.min(...ls), l1 = Math.max(...ls);
    const y0 = laneY(l0) - LANE_H / 2, y1 = laneY(l1) + LANE_H / 2; const { w, h } = size.current;
    const s = clamp(Math.min((w - RAIL - 60) / (x1 - x0), h / (y1 - y0)), 0.4, 1);
    flyTo(s, RAIL + 30 - x0 * s, h / 2 - ((y0 + y1) / 2) * s);
  };
  useEffect(() => { // a search jumps to its first match
    if (!matches || !matches.size) return;
    const i = list.findIndex((v) => matches.has(v.id)); const v = list[i]; if (!v) return;
    const lane = creators.findIndex((cr) => cr.id === v.creatorId); centreOn(cx(i), laneY(lane), Math.max(cam.current.s, 0.6));
  }, [matches]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') { setSel(''); setKeyOpen(false); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);


  const selV = sel && !sel.includes(':') ? list[pos[sel]] : null;
  const selEvNum = sel.startsWith('ev:') ? +sel.split(':')[1] : null;
  const selEv = selEvNum != null ? evList.find((m) => m.ev.num === selEvNum)?.ev : null;
  const goEv = (num, k) => { const m = marks.find((x) => x.ev.num === num && (k == null || x.k === k)) || marks.find((x) => x.ev.num === num); if (!m) return; if (selRef.current === `ev:${num}:${m.k}`) { setSel(''); return; } setSel(`ev:${num}:${m.k}`); const narrow = size.current.w < 700; centreOn(m.x, laneY(m.k), Math.max(cam.current.s, narrow ? 0.7 : 0.85), narrow ? 0.5 : 0.36); };
  const majors = wikiMajors.map((m, i) => {
    const vids = m.eps.map((n) => vidById[nToId[n]]).filter((v) => v && pos[v.id] != null); const lanes = [...new Set(m.protags.map(laneOf).filter((k) => k >= 0))].sort((a, b) => a - b);
    return vids.length && lanes.length ? { i, lanes, vids, x: Math.min(...vids.map((v) => cx(pos[v.id]))) - 24, ev: { num: i, tier: 'major', name: m.name, desc: m.desc, short: m.name, protags: m.protags } } : null;
  }).filter(Boolean);
  majors.forEach((m) => { markRef.current[`mj:${m.i}`] = { x: m.x, y: laneY(m.lanes[0]) }; });
  const goMj = (i) => { if (selRef.current === `mj:${i}`) { setSel(''); return; } const m = majors.find((x) => x.i === i); if (!m) return; setSel(`mj:${i}`); centreOn(m.x, laneY(m.lanes[0]), Math.max(cam.current.s, 0.6), size.current.w < 700 ? 0.5 : 0.36); };
  const selMj = sel.startsWith('mj:') ? majors.find((m) => `mj:${m.i}` === sel) : null;
  const stepEv = (d) => { const i = evList.findIndex((m) => m.ev.num === selEvNum); const nx = evList[i < 0 ? (d > 0 ? 0 : evList.length - 1) : i + d]; if (nx) goEv(nx.ev.num); };
  useEffect(() => { // keep the chosen event in view in the dock
    const row = dockRow.current; if (!row || selEvNum == null) return;
    const chip = row.querySelector(`[data-ev="${selEvNum}"]`); if (chip) row.scrollTo({ left: chip.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2, behavior: 'smooth' });
  }, [selEvNum, dockOpen]);
  markRef.current = Object.fromEntries(marks.map((m) => [`${m.ev.num}:${m.k}`, { x: m.x, y: laneY(m.k) }]));
  const lanes = creators.map((c, k) => ({ c, k, items: list.map((v, i) => [v, i]).filter(([v]) => v.creatorId === c.id) }));

  return (
    <div className={`sl-stage${lod.lo ? ' sl-lo' : ''}${lod.xs ? ' sl-xs' : ''}${dockOpen ? ' dock-open' : ''}`} ref={stageRef} dir="ltr"
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClickCapture={onClickCapture}
      onScroll={(e) => { e.currentTarget.scrollLeft = 0; e.currentTarget.scrollTop = 0; }}>
      <h1 className="sr-only">{t('Storyline')}</h1>
      <div className="sl-canvas" ref={canvasRef} style={{ width: WORLD_W, height: WORLD_H }}>
        <div className="sl-title" style={{ top: laneY(0) - 250 }} aria-hidden="true"><b>UNSTABLE<br />UNIVERSE</b><span>STORY TIMELINE · EPISODES 1–{Math.floor(Math.max(0, ...list.map((v) => num[v.id])))}</span></div>
        {opts.majors && majors.map((m) => (
          <button key={m.i} type="button" className="sl-major sl-ev-hit" style={{ left: m.x, top: 40, height: laneY(m.lanes[m.lanes.length - 1]) - 40 }} onClick={() => goMj(m.i)} aria-label={m.ev.name}><b>{m.ev.name}</b></button>
        ))}
        {lanes.map(({ c, k, items }) => {
          const ly = laneY(k);
          const runs = []; items.forEach(([v, i]) => { const id = primary(v); const last = runs[runs.length - 1]; if (last && last.id === id) { last.l = i; last.n += 1; } else runs.push({ id, f: i, l: i, n: 1 }); });
          const spans = runs.filter((r) => r.n > 1);
          return (
            <div key={c.id} className="sl-lane" style={{ '--c': laneColor[c.id], top: ly - LANE_H / 2, height: LANE_H }}>
              <i className="sl-line" style={{ top: LANE_H / 2, width: WORLD_W }} aria-hidden="true" />
              <svg className={`sl-beams${opts.beams ? '' : ' off'}`} width={WORLD_W} height={LANE_H} aria-hidden="true">
                <defs>
                  <linearGradient id={`bu-${c.id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity=".06" /></linearGradient>
                  <linearGradient id={`bd-${c.id}`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity=".06" /></linearGradient>
                </defs>
                {items.map(([v, i], j) => { const up = j % 2 === 0; const x = cx(i); const w = clamp(parseDuration(v.duration) / 60 * 0.55, 18, 150) || 40; const ly = LANE_H / 2; const ay = up ? ly - GAP : ly + GAP;
                  const dim = (matches && !matches.has(v.id)) || !inFocus(v);
                  return <polygon key={v.id} className={`sl-beam${dim ? (inFocus(v) ? ' dim' : ' gray') : ''}`} data-arc={primary(v)} points={`${x},${ay} ${x - w / 2},${ly} ${x + w / 2},${ly}`} fill={`url(#${up ? 'bu' : 'bd'}-${c.id})`} style={{ color: arcColor[primary(v)] || '#8f86a8' }} />; })}
              </svg>
              {spans.map(({ id, f, l }) => { const a = index.arcs[id]; const col = a ? arcColor[a.id] : '#8f86a8'; return (
                <button type="button" key={`b${f}`} onClick={() => { setSel(''); focusArc(arcId === id ? '' : id); }} disabled={!a} data-arc={id} className={`sl-brk${arcId && id !== arcId ? ' gray' : ''}`} style={{ '--ac': col, left: cx(f), width: cx(l) - cx(f), top: LANE_H / 2 + 22 }}
                 ><span>{a ? a.title : t('Standalone')}</span></button>); })}
              {items.map(([v, i], j) => {
                const up = j % 2 === 0; const col = arcColor[primary(v)] || '#8f86a8'; const x = cx(i);
                const dim = (matches && !matches.has(v.id)) || !inFocus(v);
                return (
                  <div key={v.id} className={`sl-ep ${up ? 'up' : 'dn'}${dim ? (inFocus(v) ? ' dim' : ' gray') : ''}${sel === v.id ? ' sel' : ''}`} data-arc={primary(v)} style={{ '--ac': col }}>
                    <i className="sl-stem" style={{ left: x, top: up ? LANE_H / 2 - GAP : LANE_H / 2, height: GAP }} aria-hidden="true" />
                    <button type="button" className="sl-node" style={{ left: x, top: LANE_H / 2 }} onClick={() => go(v.id)} aria-label={`${epLabel(num[v.id])} ${v.title}`}>{Number.isInteger(num[v.id]) ? num[v.id] : '+'}</button>
                    <button type="button" className={`sl-card${isWatched(v.id) ? ' seen' : ''}`} style={{ left: x - CW / 2, top: up ? LANE_H / 2 - GAP - CH : LANE_H / 2 + GAP, width: CW, height: CH }}
                      onClick={() => go(v.id)} title={v.title} aria-haspopup="dialog">
                      <span className="sl-pic"><Thumbnail video={v} small loading="eager" /><b>{epLabel(num[v.id])}</b>{parseDuration(v.duration) ? <i className="sl-dur">{formatDuration(v.duration)}</i> : null}</span>
                      <span className="sl-body"><strong className="spoiler-item">{v.title}</strong><small>{formatDate(v.uploadDate)}</small></span>
                    </button>
                  </div>
                );
              })}
              {opts.events && marks.filter((m) => m.k === k).map((m) => {
                const inF = !arcId || m.vids.some((v) => (v.arcIds || []).includes(arcId));
                return <button key={m.ev.num} type="button" className={`sl-ev ${m.ev.tier}${inF ? '' : ' gray'}${selEvNum === m.ev.num ? ' sel' : ''}`} style={{ left: m.x, top: LANE_H / 2 }} onClick={() => goEv(m.ev.num, k)} title={m.ev.short} aria-label={`${t(TIER[m.ev.tier])} ${m.ev.num}: ${m.ev.short}`}><span>{m.ev.num}</span></button>;
              })}
            </div>
          );
        })}
      </div>

      <div className="sl-rail sl-ui" aria-hidden="false">
        {creators.map((c, k) => (
          <Link key={c.id} to={ROUTES.creator(c.id)} ref={(el) => { railRef.current[k] = el; }} className="sl-face" style={{ '--c': laneColor[c.id] }} title={c.name}
            onClick={(e) => { if (!e.currentTarget.classList.contains('chip')) return; e.preventDefault(); const m = cam.current; flyTo(m.s, m.tx, size.current.h / 2 - laneY(k) * m.s); }}>
            {faceOf(c.name) ? <img className="sl-head" src={faceOf(c.name)} alt="" draggable="false" /> : <CreatorAvatar creator={c} size={44} />}<span>{c.name}</span>
          </Link>
        ))}
      </div>

      {/* floating controls: no panel behind them */}
      <div className="sl-top sl-ui">
        <div className="sl-group zoom">
          <button type="button" onClick={fit} aria-label={t('Fit')} title={t('Fit')}><Maximize2 size={17} /></button>
          <button type="button" onClick={() => zoomAt(1 / 1.4, size.current.w / 2, size.current.h / 2)} aria-label={t('Zoom out')}><Minus size={17} /></button>
          <span className="pct">{lod.pct}%</span>
          <button type="button" onClick={() => zoomAt(1.4, size.current.w / 2, size.current.h / 2)} aria-label={t('Zoom in')}><Plus size={17} /></button>
        </div>
        <ArcPicker arcs={arcs} arcColor={arcColor} counts={arcCount} value={arcId} onChange={focusArc} t={t} />
        <label className="sl-pill search"><Search size={16} aria-hidden="true" /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Search episodes')} aria-label={t('Search episodes')} />{matches && <em>{matches.size}</em>}</label>
        <Settings opts={opts} set={change} t={t} />
      </div>

      {arcId && <button type="button" className="sl-pill on sl-focus sl-ui" onClick={() => focusArc('')}><X size={15} />{index.arcs[arcId]?.title}</button>}

      <div className="sl-bottom sl-ui">
        <div className="sl-btnrow">
          <button type="button" className={`sl-pill${keyOpen ? ' on' : ''}`} onClick={() => setKeyOpen((o) => !o)} aria-expanded={keyOpen}><Info size={16} />{t('Key')}</button>
          <button type="button" className={`sl-pill${dockOpen ? ' on' : ''}`} onClick={() => setDockOpen((o) => !o)} aria-expanded={dockOpen}><i className="sl-glyph key" /><i className="sl-glyph notable" /><i className="sl-glyph minor" />{t('Events')}</button>
        </div>
        {keyOpen && (
          <div className="sl-key" role="dialog" aria-label={t('Key')}>
            <h3>{t('Reading the map')}</h3>
            <p><b className="sl-node k">12</b>{t('An episode, numbered as on the Unstable Universe Wiki. Click it to read about it.')}</p>
            <p><i className="sl-glyph key" />{t('Highlight: a storyline’s biggest twist')}</p>
            <p><i className="sl-glyph notable" />{t('Notable event: a turning point in one storyline')}</p>
            <p><i className="sl-glyph minor" />{t('Minor event: a smaller moment worth knowing. Click any mark to read it.')}</p>
            <p><i className="sl-k-beam" />{t('Beam: how long the episode runs, shown on the line')}</p>
            <p><i className="sl-k-brk" />{t('One arc, from its first to its last episode on that line')}</p>
            <p><i className="sl-k-mark" />{t('A key arc begins here')}</p>
            <p><i className="sl-k-card" />{t('The card’s top colour is its arc')}</p>
            <p className="soft">{t('Time runs left to right. Drag to move, scroll or pinch to zoom.')}</p>
            <small>{t('Episode summaries: Unstable Universe Wiki, CC BY-SA 3.0')}</small>
          </div>
        )}
      </div>

      {dockOpen && (
        <div className="sl-dock sl-ui" role="region" aria-label={t('Events')}>
          <div className="sl-dock-row" ref={dockRow}>
            {evList.map((m) => (
              <button key={m.ev.num} type="button" data-ev={m.ev.num} className={`sl-chip-ev${selEvNum === m.ev.num ? ' sel' : ''}`} onClick={() => goEv(m.ev.num)} onPointerEnter={() => undefined}>
                <i className={`sl-glyph big ${m.ev.tier}`}><span>{m.ev.num}</span></i><span className="tx">{m.ev.short}</span>
              </button>
            ))}
          </div>
          <div className="sl-dock-step"><button type="button" onClick={() => stepEv(-1)} aria-label={t('Previous event')}><ChevronLeft size={18} /></button><button type="button" onClick={() => stepEv(1)} aria-label={t('Next event')}><ChevronRight size={18} /></button></div>
        </div>
      )}
      {selEv && (
        <EventPanel key={selEv.num} ev={selEv} vids={marks.find((m) => m.ev.num === selEv.num)?.vids || []} num={num} popRef={popRef}
          prev={(() => { const i = evList.findIndex((m) => m.ev.num === selEv.num); return evList[i - 1]?.ev.num; })()} next={(() => { const i = evList.findIndex((m) => m.ev.num === selEv.num); return evList[i + 1]?.ev.num; })()}
          onGoEv={(n) => goEv(n)} onGoEp={go} onClose={() => setSel('')} />
      )}
      {selMj && (
        <EventPanel key={`mj${selMj.i}`} ev={selMj.ev} vids={selMj.vids} num={num} popRef={popRef} prev={majors[majors.indexOf(selMj) - 1] ? majors[majors.indexOf(selMj) - 1].i + 1 : null} next={majors[majors.indexOf(selMj) + 1] ? majors[majors.indexOf(selMj) + 1].i + 1 : null}
          onGoEv={(n) => goMj(n - 1)} onGoEp={go} onClose={() => setSel('')} />
      )}
      {selV && (
        <EpisodePanel key={selV.id} v={selV} archive={archive} arcColor={arcColor} n={num[selV.id]} mine={list.filter((x) => x.creatorId === selV.creatorId)} popRef={popRef}
          onGo={go} onClose={() => setSel('')} onFocusArc={(id) => focusArc(id)} />
      )}
    </div>
  );
}
