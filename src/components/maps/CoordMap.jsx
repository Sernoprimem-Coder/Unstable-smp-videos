import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import IconButton from '../common/IconButton';
import Button from '../common/Button';
import T from '../common/T';
import useT from '../../hooks/useT';
import { matchesQuery } from '../../utils/normalizeSearch';

const SPACE = 2000; const HALF = SPACE / 2; const EXTENT = 110000; const R = 900;
const RINGS = [1000, 10000, 50000, 100000];
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const clampC = (c, s) => clamp(c, SPACE / s / 2, SPACE - SPACE / s / 2);
// compressed = square-root scale so the crowded area near spawn stays readable; true scale = linear.
const project = (mode, v) => (mode === 'linear' ? (v / EXTENT) * R : Math.sign(v) * Math.sqrt(Math.abs(v) / EXTENT) * R);
const hasXY = (l) => l.x != null && l.z != null;
const dist = (l) => Math.round(Math.hypot(l.x, l.z));
const num = (n) => Math.round(n).toLocaleString('en-US');

export default function CoordMap({ landmarks, query = '' }) {
  const t = useT();
  const [mode, setMode] = useState('compressed');
  const [view, setView] = useState({ s: 1, cx: HALF, cy: HALF });
  const [selectedId, setSelectedId] = useState(null);
  const [size, setSize] = useState(600);
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const wrapRef = useRef(null); const svgRef = useRef(null); const pointers = useRef(new Map());

  const plotted = useMemo(() => landmarks.filter(hasXY), [landmarks]);
  const canPlot = plotted.length >= 2;
  const matches = useCallback((l) => !query || matchesQuery([l.name, l.note], query), [query]);
  const shown = useMemo(() => landmarks.filter(matches).sort((a, b) => (hasXY(b) - hasXY(a)) || (hasXY(a) ? dist(a) - dist(b) : a.name.localeCompare(b.name))), [landmarks, matches]);
  const pos = useMemo(() => plotted.map((l) => ({ ...l, px: HALF + project(mode, l.x), py: HALF + project(mode, l.z) })), [plotted, mode]);
  const selected = landmarks.find((l) => l.id === selectedId);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([e]) => setSize(Math.max(100, Math.min(e.contentRect.width, e.contentRect.height))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [canPlot]);

  const zoomAt = useCallback((factor, u = 0.5, v = 0.5) => setView((p) => {
    const s = clamp(p.s * factor, 1, 80);
    if (s === p.s) return p;
    const w = SPACE / p.s; const w2 = SPACE / s;
    const mx = p.cx - w / 2 + u * w; const my = p.cy - w / 2 + v * w;
    return { s, cx: clampC(mx - u * w2 + w2 / 2, s), cy: clampC(my - v * w2 + w2 / 2, s) };
  }), []);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const r = el.getBoundingClientRect(); const m = Math.min(r.width, r.height);
      zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, clamp((e.clientX - r.left - (r.width - m) / 2) / m, 0, 1), clamp((e.clientY - r.top - (r.height - m) / 2) / m, 0, 1));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [canPlot, zoomAt]);

  const onPointerDown = (e) => { e.currentTarget.setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); setDragging(true); };
  const onPointerMove = (e) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    if (pointers.current.size === 1) {
      setView((p) => { const upp = SPACE / p.s / size; return { ...p, cx: clampC(p.cx - (cur.x - prev.x) * upp, p.s), cy: clampC(p.cy - (cur.y - prev.y) * upp, p.s) }; });
    } else if (pointers.current.size === 2) {
      const other = [...pointers.current.values()].find((q) => q !== prev);
      const d0 = Math.hypot(prev.x - other.x, prev.y - other.y); const d1 = Math.hypot(cur.x - other.x, cur.y - other.y);
      if (d0 > 0) zoomAt(d1 / d0);
    }
    pointers.current.set(e.pointerId, cur);
  };
  const endPointer = (e) => { pointers.current.delete(e.pointerId); if (!pointers.current.size) setDragging(false); };

  const w = SPACE / view.s; const minX = view.cx - w / 2; const minY = view.cy - w / 2; const upp = w / size;

  // Label placement: selected and searched places first, then by distance from spawn; skip labels that would overlap.
  const labelIds = useMemo(() => {
    const order = [...pos].sort((a, b) => ((b.id === selectedId) - (a.id === selectedId)) || (matches(b) - matches(a)) || dist(a) - dist(b));
    const placed = []; const out = new Set();
    order.forEach((l) => {
      const sx = (l.px - minX) / upp; const sy = (l.py - minY) / upp;
      if (sx < -10 || sy < -10 || sx > size + 10 || sy > size + 10) return;
      const box = [sx + 8, sy - 8, sx + 14 + l.name.length * 6.8, sy + 8];
      if (placed.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) return;
      placed.push(box); out.add(l.id);
    });
    return out;
  }, [pos, minX, minY, upp, size, selectedId, matches]);

  const select = (l, center) => {
    setSelectedId(l.id); setCopied(false);
    if (center && hasXY(l)) {
      const p = pos.find((q) => q.id === l.id); const s = mode === 'linear' ? 20 : 4;
      setView({ s, cx: clampC(p.px, s), cy: clampC(p.py, s) });
    }
  };
  const copy = async (l) => {
    try { await navigator.clipboard.writeText(`${Math.round(l.x)} ${l.y ?? '~'} ${Math.round(l.z)}`); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ }
  };
  const changeMode = (m) => { setMode(m); setView({ s: 1, cx: HALF, cy: HALF }); };

  return (
    <section className="card stack coord-map" aria-label={t('Coordinate map')}>
      <div className="row coord-head">
        <h3 className="card-title"><T>Coordinate map</T></h3>
        {canPlot && (
          <div className="row" role="radiogroup" aria-label={t('Scale')}>
            <button type="button" role="radio" aria-checked={mode === 'compressed'} className={`chip${mode === 'compressed' ? ' is-active' : ''}`} onClick={() => changeMode('compressed')}>{t('Compressed')}</button>
            <button type="button" role="radio" aria-checked={mode === 'linear'} className={`chip${mode === 'linear' ? ' is-active' : ''}`} onClick={() => changeMode('linear')}>{t('True scale')}</button>
          </div>
        )}
      </div>
      {canPlot && (
        <>
          <p className="muted small"><T>Drag to move, scroll or pinch to zoom, tap a place for details. Rings are 1k, 10k, 50k and 100k blocks from spawn. Compressed scale spreads out the crowded area near spawn.</T></p>
          <div ref={wrapRef} className={`coord-wrap${dragging ? ' dragging' : ''}`}>
            <svg
              ref={svgRef} viewBox={`${minX} ${minY} ${w} ${w}`} role="img" aria-label={t('Coordinate map')}
              onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endPointer} onPointerCancel={endPointer}
            >
              <line x1={0} y1={HALF} x2={SPACE} y2={HALF} stroke="var(--border)" strokeWidth={upp} />
              <line x1={HALF} y1={0} x2={HALF} y2={SPACE} stroke="var(--border)" strokeWidth={upp} />
              {RINGS.map((d) => { const r = Math.abs(project(mode, d)); return (
                <g key={d}>
                  <circle cx={HALF} cy={HALF} r={r} fill="none" stroke="var(--border-strong)" strokeWidth={upp} strokeDasharray={`${6 * upp} ${6 * upp}`} />
                  <text x={HALF + 4 * upp} y={HALF - r - 4 * upp} fontSize={11 * upp} fill="var(--muted)">{d / 1000}k</text>
                </g>
              ); })}
              {pos.map((l) => {
                const on = matches(l); const sel = l.id === selectedId;
                return (
                  <g key={l.id} className="coord-pin" opacity={on ? 1 : 0.25} tabIndex={0} role="button" aria-label={l.name} onPointerDown={(e) => e.stopPropagation()} onClick={() => select(l)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(l); } }}>
                    <circle cx={l.px} cy={l.py} r={14 * upp} fill="transparent" />
                    {sel && <circle cx={l.px} cy={l.py} r={10 * upp} fill="none" stroke="var(--gold-bright)" strokeWidth={2 * upp} />}
                    <circle cx={l.px} cy={l.py} r={(l.id === 'spawn' ? 6 : 5) * upp} fill={l.id === 'spawn' ? 'var(--gold-bright)' : 'var(--gold)'} stroke="var(--bg)" strokeWidth={1.5 * upp} />
                    {labelIds.has(l.id) && <text x={l.px + 9 * upp} y={l.py + 4 * upp} fontSize={12 * upp} fill="var(--text)" stroke="var(--bg-2)" strokeWidth={3 * upp} paintOrder="stroke" style={{ pointerEvents: 'none' }}>{l.name}</text>}
                  </g>
                );
              })}
            </svg>
            <div className="coord-controls">
              <IconButton icon={ZoomIn} label="Zoom in" onClick={() => zoomAt(1.5)} />
              <IconButton icon={ZoomOut} label="Zoom out" onClick={() => zoomAt(1 / 1.5)} />
              <IconButton icon={Maximize} label="Reset view" onClick={() => setView({ s: 1, cx: HALF, cy: HALF })} />
            </div>
            <span className="coord-compass" aria-hidden="true">N ↑ (−Z) · E → (+X)</span>
          </div>
        </>
      )}
      {selected && (
        <div className="coord-detail stack" role="status">
          <h4>{selected.name}</h4>
          <p className="secondary">{hasXY(selected) ? <>X {num(selected.x)} · Y {selected.y ?? '?'} · Z {num(selected.z)} <span className="muted">(≈ {num(dist(selected))} {t('blocks from spawn')})</span></> : t('No known coordinates.')}</p>
          {selected.note && <p className="secondary small">{selected.note}</p>}
          <div className="row">
            {hasXY(selected) && <Button size="sm" icon={copied ? Check : Copy} onClick={() => copy(selected)}>{copied ? t('Copied') : t('Copy coordinates')}</Button>}
            {selected.wikiUrl && <Button size="sm" icon={ExternalLink} href={selected.wikiUrl}>{t('Wiki page')}</Button>}
            {selected.sourceUrl && !selected.wikiUrl && <Button size="sm" icon={ExternalLink} href={selected.sourceUrl}>{t('Source')}</Button>}
          </div>
        </div>
      )}
      {shown.length === 0 ? <p className="muted small"><T>No matching places.</T></p> : (
        <ul className="coord-list list-plain">
          {shown.map((l) => (
            <li key={l.id}>
              <button type="button" className={`coord-item${l.id === selectedId ? ' is-selected' : ''}`} onClick={() => select(l, true)}>
                <strong>{l.name}</strong>
                <span className="muted small">{hasXY(l) ? `${num(l.x)}, ${num(l.z)}` : t('no coordinates')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="muted small"><T>Coordinates come from community lists, not official sources, and the story sometimes moves places. Notes are from the Unstable Universe Wiki (CC BY-SA 3.0).</T></p>
    </section>
  );
}
