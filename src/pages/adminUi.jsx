import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';

export const field = { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--elevated)', color: 'var(--text)', font: 'inherit' };
export const labelStyle = { display: 'grid', gap: 5, fontSize: 13, color: 'var(--text-2)' };

export const CSS = `
.adm-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;margin-bottom:12px}
.adm-tab{white-space:nowrap;padding:8px 14px;border-radius:999px;border:1px solid var(--border);background:var(--card);color:var(--text-2);cursor:pointer;font:inherit;font-size:14px}
.adm-tab.on{border-color:var(--gold);color:var(--gold-bright);background:var(--elevated)}
.adm-tab b{margin-left:6px;color:var(--muted);font-weight:500}
.adm-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}
.adm-vcard{border:1px solid var(--border);border-radius:14px;background:var(--card);overflow:hidden;display:flex;flex-direction:column}
.adm-vcard.sel{border-color:var(--gold)}
.adm-vcard img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:var(--elevated)}
.adm-vbody{padding:10px 12px;display:grid;gap:6px;flex:1}
.adm-vtitle{font-weight:600;font-size:14px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.adm-stats{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.adm-stat{border:1px solid var(--border);border-radius:12px;padding:12px;background:var(--card);cursor:pointer;text-align:left;color:var(--text);font:inherit}
.adm-stat strong{display:block;font-size:26px;color:var(--gold-bright)}
.adm-bar{position:sticky;top:calc(var(--header-h, 64px) + 6px);z-index:20;display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 12px;border:1px solid var(--gold);border-radius:12px;background:var(--elevated);box-shadow:var(--shadow)}
.adm-row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:10px 0;border-top:1px solid var(--border)}
.adm-chip{display:inline-block;padding:2px 8px;border-radius:999px;border:1px solid var(--border);font-size:12px;color:var(--text-2)}
.adm-chip.x{cursor:pointer;border-color:var(--gold);color:var(--gold-bright)}
.adm-toast{position:fixed;left:50%;bottom:calc(var(--bottom-nav-h, 64px) + 14px);transform:translateX(-50%);z-index:6000;max-width:92vw;padding:10px 16px;border-radius:12px;background:var(--elevated);border:1px solid var(--gold);color:var(--gold-bright);box-shadow:var(--shadow)}
`;

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 5000, background: 'rgba(0,0,0,0.72)', overflow: 'auto', padding: '4vh 12px' }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="card stack" style={{ maxWidth: wide ? 900 : 720, margin: '0 auto', padding: 20 }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>{title}</h3>
          <button type="button" className="btn btn-outline btn-sm" aria-label="Close" onClick={onClose}><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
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
    <div style={{ display: 'grid', gap: 6 }}>
      {list.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {list.map((x) => <button key={x} type="button" className="adm-chip x" title="Remove" onClick={() => onChange(list.filter((y) => y !== x))}>{x} ×</button>)}
        </div>
      )}
      <input style={field} value={t} placeholder={placeholder} onChange={(e) => setT(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(t); } }} onBlur={() => t.trim() && add(t)} />
    </div>
  );
}

// options: [{ id, label }]. Search, then press a result to add it. Press a chip to remove it.
export function IdsPicker({ value, onChange, options }) {
  const [q, setQ] = useState('');
  const list = Array.isArray(value) ? value : [];
  const byId = useMemo(() => Object.fromEntries(options.map((o) => [o.id, o.label])), [options]);
  const hits = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return [];
    return options.filter((o) => !list.includes(o.id) && `${o.label} ${o.id}`.toLowerCase().includes(n)).slice(0, 8);
  }, [q, options, list]);
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      {list.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {list.map((id) => <button key={id} type="button" className="adm-chip x" title="Remove" onClick={() => onChange(list.filter((y) => y !== id))}>{byId[id] || id} ×</button>)}
        </div>
      )}
      <input style={field} value={q} placeholder="Search to add…" onChange={(e) => setQ(e.target.value)} />
      {hits.length > 0 && (
        <div style={{ display: 'grid', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
          {hits.map((o) => <button key={o.id} type="button" className="adm-tab" style={{ borderRadius: 0, border: 0, textAlign: 'left' }} onClick={() => { onChange([...list, o.id]); setQ(''); }}>{o.label}</button>)}
        </div>
      )}
    </div>
  );
}
