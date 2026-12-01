import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, X } from 'lucide-react';

export const field = { width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-strong)', background: 'var(--bg-2)', color: 'var(--text)', font: 'inherit', fontSize: 14 };
export const labelStyle = { display: 'grid', gap: 6, fontSize: 13, color: 'var(--text-2)', fontWeight: 600 };

export const CSS = `
.adm{display:grid;gap:16px;--adm-r:14px}
.adm *,.adm-ov *,.adm-toast *{box-sizing:border-box}
.adm input:focus-visible,.adm select:focus-visible,.adm textarea:focus-visible,.adm-ov input:focus-visible,.adm-ov select:focus-visible,.adm-ov textarea:focus-visible{outline:2px solid var(--gold);outline-offset:1px}
.adm-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 16px;border:1px solid var(--border);border-radius:var(--adm-r);background:linear-gradient(135deg,rgba(214,174,99,.12),rgba(26,23,38,.6) 55%);}
.adm-user{display:flex;align-items:center;gap:12px;min-width:0}
.adm-user b{display:block;font-size:15px}
.adm-user span{display:flex;align-items:center;gap:5px;font-size:12.5px;color:var(--text-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.adm-avatar{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:17px;color:#1a1308;background:linear-gradient(135deg,var(--gold-bright),var(--gold));flex:none}
.adm-layout{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
@media(min-width:900px){.adm-layout{grid-template-columns:208px minmax(0,1fr);align-items:start}}
.adm-rail{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 6px;scrollbar-width:thin}
@media(min-width:900px){.adm-rail{flex-direction:column;overflow:visible;position:sticky;top:calc(var(--header-h,64px) + 14px);padding:8px;border:1px solid var(--border);border-radius:var(--adm-r);background:var(--card)}}
.adm-nav{display:flex;align-items:center;gap:10px;white-space:nowrap;padding:9px 12px;border-radius:10px;border:1px solid transparent;background:transparent;color:var(--text-2);cursor:pointer;font:inherit;font-size:14px;text-align:left;flex:none}
@media(max-width:899px){.adm-nav{border-color:var(--border);background:var(--card);border-radius:999px}}
.adm-nav:hover{color:var(--text);background:var(--elevated)}
.adm-nav.on{color:var(--gold-bright);background:var(--elevated);border-color:var(--border-strong)}
.adm-nav .n{margin-left:auto;font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
.adm-nav.on .n{color:var(--gold)}
.adm-sep{height:1px;background:var(--border);margin:4px 6px}
@media(max-width:899px){.adm-sep{display:none}}
.adm-main{min-width:0;display:grid;gap:16px}
.adm-panel{border:1px solid var(--border);border-radius:var(--adm-r);background:var(--card);padding:16px;display:grid;gap:14px}
.adm-ph{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:space-between}
.adm-ph h3{margin:0;font-family:var(--font-body);font-size:16px;display:flex;align-items:center;gap:8px}
.adm-ph h3 svg{color:var(--gold)}
.adm-sub{margin:0;color:var(--text-2);font-size:13px}
.adm-stats{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.adm-stat{position:relative;display:grid;gap:2px;text-align:left;border:1px solid var(--border);border-radius:12px;padding:12px 12px 12px;background:var(--bg-2);cursor:pointer;color:var(--text);font:inherit;transition:transform .15s,border-color .15s}
.adm-stat:hover{border-color:var(--gold);transform:translateY(-2px)}
.adm-stat .ic{width:32px;height:32px;border-radius:9px;display:grid;place-items:center;background:rgba(214,174,99,.14);color:var(--gold-bright);margin-bottom:6px}
.adm-stat strong{font-size:26px;line-height:1;color:var(--text)}
.adm-stat small{color:var(--text-2);font-size:13px}
.adm-stat em{font-style:normal;font-size:11.5px;color:var(--gold-bright);margin-top:4px}
.adm-input{width:100%;padding:11px 14px;border-radius:12px;border:1px solid var(--border-strong);background:var(--bg-2);color:var(--text);font:inherit;font-size:14px}
.adm-search{position:relative}
.adm-search svg{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--muted);pointer-events:none}
.adm-search input{padding-left:38px}
.adm-picklist{display:grid;border:1px solid var(--border);border-radius:12px;overflow:hidden}
.adm-hit{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px 14px;background:var(--bg-2);border:0;border-top:1px solid var(--border);color:var(--text);font:inherit;font-size:14px;text-align:left;cursor:pointer}
.adm-hit:first-child{border-top:0}
.adm-hit:hover{background:var(--elevated)}
.adm-hit small{color:var(--muted);text-transform:capitalize}
.adm-filters{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.adm-chips{display:flex;gap:6px;flex-wrap:wrap}
.adm-pill{padding:6px 12px;border-radius:999px;border:1px solid var(--border);background:var(--bg-2);color:var(--text-2);cursor:pointer;font:inherit;font-size:13px}
.adm-pill.on{border-color:var(--gold);color:var(--gold-bright);background:var(--elevated)}
.adm-seg{display:inline-flex;border:1px solid var(--border-strong);border-radius:10px;overflow:hidden}
.adm-seg button{padding:7px 12px;background:var(--bg-2);color:var(--text-2);border:0;cursor:pointer;font:inherit;font-size:13px;display:flex;gap:6px;align-items:center}
.adm-seg button.on{background:var(--elevated);color:var(--gold-bright)}
.adm-grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.adm-vcard{position:relative;border:1px solid var(--border);border-radius:var(--adm-r);background:var(--card);overflow:hidden;display:flex;flex-direction:column;transition:border-color .15s,transform .15s}
.adm-vcard:hover{border-color:var(--border-strong);transform:translateY(-2px)}
.adm-vcard.sel{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold)}
.adm-thumb{position:relative;display:block;width:100%;aspect-ratio:16/9;background:var(--elevated);overflow:hidden}
.adm-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.adm-dur{position:absolute;right:8px;bottom:8px;padding:2px 7px;border-radius:6px;background:rgba(0,0,0,.78);font-size:12px;font-weight:600;color:#fff}
.adm-check{position:absolute;left:8px;top:8px;width:26px;height:26px;border-radius:8px;border:2px solid rgba(255,255,255,.75);background:rgba(0,0,0,.45);display:grid;place-items:center;cursor:pointer;padding:0;color:#1a1308}
.adm-check.on{background:var(--gold);border-color:var(--gold)}
.adm-vbody{padding:12px;display:grid;gap:8px;flex:1;align-content:start}
.adm-vtitle{font-weight:650;font-size:14.5px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.adm-meta{font-size:12.5px;color:var(--text-2)}
.adm-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;border:1px solid var(--border);font-size:11.5px;color:var(--text-2);background:transparent;font-family:inherit}
.adm-chip.x{cursor:pointer;border-color:var(--border-strong);color:var(--gold-bright)}
.adm-chip.gold{border-color:var(--gold);color:var(--gold-bright);background:rgba(214,174,99,.1)}
.adm-chip.green{border-color:rgba(124,201,138,.5);color:var(--success)}
.adm-chip.warn{border-color:rgba(229,115,107,.5);color:var(--danger)}
.adm-actions{display:flex;gap:6px;margin-top:auto;padding-top:2px}
.adm-actions .btn{flex:1;justify-content:center}
.adm-list{display:grid;border:1px solid var(--border);border-radius:var(--adm-r);overflow:hidden}
.adm-item{display:flex;align-items:center;gap:12px;padding:10px 12px;border-top:1px solid var(--border);background:var(--card);transition:background .12s}
.adm-item:first-child{border-top:0}
.adm-item:hover{background:var(--elevated)}
.adm-item.sel{background:rgba(214,174,99,.08)}
.adm-item .t{flex:1;min-width:0}
.adm-item .t b{display:block;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.adm-item .t span{display:block;font-size:12.5px;color:var(--text-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.adm-av{width:42px;height:42px;border-radius:10px;object-fit:cover;background:var(--elevated);flex:none;display:grid;place-items:center;color:var(--gold-bright);font-weight:800;overflow:hidden}
.adm-av img{width:100%;height:100%;object-fit:cover}
.adm-vthumb{width:96px;height:54px;border-radius:8px;object-fit:cover;background:var(--elevated);flex:none}
.adm-row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:10px 4px;border-top:1px solid var(--border)}
.adm-row:first-of-type{border-top:0}
.adm-bar{position:sticky;top:calc(var(--header-h,64px) + 8px);z-index:20;display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 12px;border:1px solid var(--gold);border-radius:14px;background:var(--elevated);box-shadow:var(--shadow)}
.adm-bar strong{color:var(--gold-bright);margin-right:4px}
.adm-empty{display:grid;justify-items:center;gap:6px;text-align:center;padding:26px 12px;color:var(--text-2)}
.adm-empty .ic{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:rgba(214,174,99,.12);color:var(--gold-bright)}
.adm-empty b{color:var(--text);font-size:15px}
.adm-empty p{margin:0;font-size:13px;max-width:360px}
.adm-toast{position:fixed;left:50%;bottom:calc(var(--bottom-nav-h,64px) + 14px);transform:translateX(-50%);z-index:6000;max-width:92vw;display:flex;gap:14px;align-items:center;padding:11px 16px;border-radius:14px;background:var(--elevated);border:1px solid var(--gold);color:var(--text);box-shadow:var(--shadow);font-size:14px}
.adm-toast button{background:var(--gold);color:#1a1308;border:0;border-radius:8px;padding:5px 12px;font:inherit;font-weight:700;cursor:pointer}
@media(min-width:900px){.adm-toast{bottom:24px}}
.adm-ov{position:fixed;inset:0;z-index:5000;background:rgba(4,3,8,.72);backdrop-filter:blur(3px);display:flex;justify-content:flex-end;animation:adm-fade .15s}
.adm-drawer{width:min(720px,100%);height:100%;background:var(--card);border-left:1px solid var(--border-strong);display:flex;flex-direction:column;animation:adm-slide .2s ease-out}
.adm-dh{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 18px;border-bottom:1px solid var(--border)}
.adm-dh h3{margin:0;font-size:18px}
.adm-db{flex:1;overflow:auto;padding:18px;display:grid;gap:16px;align-content:start}
.adm-df{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:12px 18px;border-top:1px solid var(--border);background:var(--elevated)}
@keyframes adm-fade{from{opacity:0}to{opacity:1}}
@keyframes adm-slide{from{transform:translateX(40px);opacity:.4}to{transform:none;opacity:1}}
.adm-fgrid{display:grid;gap:14px;grid-template-columns:repeat(2,minmax(0,1fr))}
.adm-fgrid .full{grid-column:1/-1}
@media(max-width:620px){.adm-fgrid{grid-template-columns:minmax(0,1fr)}}
.adm-sec{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--gold);font-weight:700;margin:6px 0 -4px;grid-column:1/-1}
.adm-toggle{display:flex;align-items:center;gap:10px;cursor:pointer;color:var(--text);font-weight:500;font-size:14px}
.adm-toggle i{position:relative;width:40px;height:22px;border-radius:999px;background:var(--elevated);border:1px solid var(--border-strong);flex:none;transition:background .15s}
.adm-toggle i:after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--text-2);transition:transform .15s,background .15s}
.adm-toggle input:checked+i{background:rgba(214,174,99,.35);border-color:var(--gold)}
.adm-toggle input:checked+i:after{transform:translateX(18px);background:var(--gold-bright)}
.adm-toggle input{position:absolute;opacity:0;pointer-events:none}
.adm-preview{display:flex;gap:12px;align-items:center;padding:10px;border:1px dashed var(--border-strong);border-radius:12px;background:var(--bg-2)}
.adm-preview img{width:120px;height:68px;object-fit:cover;border-radius:8px;background:var(--elevated)}
.adm-ytsetup ol{margin:0;padding-left:20px;display:grid;gap:8px;color:var(--text-2);font-size:14px;line-height:1.5}
.adm-ytsetup code{background:var(--bg-2);padding:1px 6px;border-radius:6px;font-size:12.5px}
.adm-skel{height:14px;border-radius:6px;background:linear-gradient(90deg,var(--elevated),var(--card),var(--elevated));background-size:200% 100%;animation:adm-sh 1.2s infinite}
@keyframes adm-sh{to{background-position:-200% 0}}
`;

export function Panel({ icon: Icon, title, sub, actions, children }) {
  return (
    <section className="adm-panel">
      {(title || actions) && (
        <div className="adm-ph">
          <div style={{ minWidth: 0 }}>
            {title && <h3>{Icon && <Icon size={18} aria-hidden="true" />}{title}</h3>}
            {sub && <p className="adm-sub" style={{ marginTop: 4 }}>{sub}</p>}
          </div>
          {actions && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="adm-empty">
      {Icon && <div className="ic"><Icon size={24} aria-hidden="true" /></div>}
      <b>{title}</b>
      {children && <p>{children}</p>}
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="adm-toggle">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <i aria-hidden="true" />
      <span>{label}</span>
    </label>
  );
}

// Side drawer on desktop, full screen on phones. Esc closes it.
export function Modal({ title, onClose, children, footer }) {
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [onClose]);
  return createPortal(
    <div className="adm-ov" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="adm-drawer" role="dialog" aria-modal="true" aria-label={title}>
        <div className="adm-dh">
          <h3>{title}</h3>
          <button type="button" className="btn btn-outline btn-sm" aria-label="Close" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="adm-db">{children}</div>
        {footer && <div className="adm-df">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function TagsInput({ value, onChange, placeholder = 'Type and press Enter' }) {
  const [t, setT] = useState('');
  const list = Array.isArray(value) ? value : [];
  const add = (s) => {
    const items = s.split(',').map((x) => x.trim()).filter(Boolean);
    if (items.length) onChange([...new Set([...list, ...items])]);
    setT('');
  };
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {list.length > 0 && (
        <div className="adm-chips">
          {list.map((x) => <button key={x} type="button" className="adm-chip x" title="Remove" onClick={() => onChange(list.filter((y) => y !== x))}>{x} <X size={11} /></button>)}
        </div>
      )}
      <input style={field} value={t} placeholder={placeholder} onChange={(e) => setT(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(t); } }} onBlur={() => t.trim() && add(t)} />
    </div>
  );
}

// options: [{ id, label }]. Search, then press a result to add it. Press a chip to remove it.
export function IdsPicker({ value, onChange, options, single }) {
  const [q, setQ] = useState('');
  const list = Array.isArray(value) ? value : [];
  const byId = useMemo(() => Object.fromEntries(options.map((o) => [o.id, o.label])), [options]);
  const hits = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return [];
    return options.filter((o) => !list.includes(o.id) && `${o.label} ${o.id}`.toLowerCase().includes(n)).slice(0, 8);
  }, [q, options, list]);
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {list.length > 0 && (
        <div className="adm-chips">
          {list.map((id) => <button key={id} type="button" className="adm-chip gold" title="Remove" onClick={() => onChange(list.filter((y) => y !== id))}>{byId[id] || id} <X size={11} /></button>)}
        </div>
      )}
      {!(single && list.length) && <input style={field} value={q} placeholder="Search to add…" onChange={(e) => setQ(e.target.value)} />}
      {hits.length > 0 && (
        <div className="adm-picklist">
          {hits.map((o) => <button key={o.id} type="button" className="adm-hit" onClick={() => { onChange([...list, o.id]); setQ(''); }}><span>{o.label}</span><Plus size={14} aria-hidden="true" /></button>)}
        </div>
      )}
    </div>
  );
}

// List of { characterId, label } rows (character relationships).
export function RelationsInput({ value, onChange, options }) {
  const list = Array.isArray(value) ? value : [];
  const set = (i, patch) => onChange(list.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {list.map((r, i) => (
        <div key={i} style={{ display: 'grid', gap: 8, gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr) auto' }}>
          <select style={field} value={r.characterId || ''} onChange={(e) => set(i, { characterId: e.target.value })}>
            <option value="">Pick a character…</option>
            {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
          <input style={field} placeholder="Relation (ally, rival…)" value={r.label || ''} onChange={(e) => set(i, { label: e.target.value })} />
          <button type="button" className="btn btn-outline btn-sm" aria-label="Remove" onClick={() => onChange(list.filter((_, j) => j !== i))}><X size={15} /></button>
        </div>
      ))}
      <div><button type="button" className="btn btn-outline btn-sm" onClick={() => onChange([...list, { characterId: '', label: '' }])}><Plus size={15} />Add relation</button></div>
    </div>
  );
}

// List of { label, url } rows (wiki sources).
export function SourcesInput({ value, onChange }) {
  const list = Array.isArray(value) ? value : [];
  const set = (i, patch) => onChange(list.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {list.map((r, i) => (
        <div key={i} style={{ display: 'grid', gap: 8, gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.4fr) auto' }}>
          <input style={field} placeholder="Label" value={r.label || ''} onChange={(e) => set(i, { label: e.target.value })} />
          <input style={field} placeholder="https://…" value={r.url || ''} onChange={(e) => set(i, { url: e.target.value })} />
          <button type="button" className="btn btn-outline btn-sm" aria-label="Remove" onClick={() => onChange(list.filter((_, j) => j !== i))}><X size={15} /></button>
        </div>
      ))}
      <div><button type="button" className="btn btn-outline btn-sm" onClick={() => onChange([...list, { label: '', url: '' }])}><Plus size={15} />Add source</button></div>
    </div>
  );
}

// Files in /public (like avatars/x.png) need the app's base path; full links are used as they are.
export const assetUrl = (p) => (!p ? '' : /^(https?:|data:|blob:)/.test(p) ? p : `${import.meta.env.BASE_URL || './'}${String(p).replace(/^\/+/, '')}`);

export function Avatar({ src, label }) {
  const [bad, setBad] = useState(false);
  const url = assetUrl(src);
  return (
    <div className="adm-av" aria-hidden="true">
      {url && !bad ? <img src={url} alt="" loading="lazy" onError={() => setBad(true)} /> : (String(label || '?').trim()[0] || '?').toUpperCase()}
    </div>
  );
}

// Toast lives on <body> so page animations and transforms cannot move it.
export function Toast({ toast, onUndo }) {
  if (!toast) return null;
  return createPortal(
    <div className="adm-toast" role="status"><span>{toast.text}</span>{toast.undo && <button type="button" onClick={onUndo}>Undo</button>}</div>,
    document.body,
  );
}
