import { LayoutGrid } from 'lucide-react';
import { Panel } from './adminUi';
import '../styles/admin-arc-style.css';

const OPTIONS = [
  { key: 'grid', title: 'Every video', sub: 'A slim title bar, then a picture of every video in the arc.' },
  { key: 'side', title: 'Side by side', sub: 'The title next to up to 4 video pictures, bright with no dark shade.' },
  { key: 'cover', title: 'Big cover', sub: 'A big title over a mosaic of up to 4 pictures.' },
];

// Owner tools > Overview: pick how the arc cards look for EVERYONE. Saved with the other owner changes; switch back any time.
export default function AdminArcStyle({ ov, busy, commit }) {
  const current = ['grid', 'cover', 'side'].includes(ov?.site?.arcStyle) ? ov.site.arcStyle : 'grid';
  const pick = (key) => {
    if (key === current || busy) return;
    commit({ ...ov, site: { ...(ov?.site || {}), arcStyle: key } }, ({ cover: 'Arc cards now use the big cover look.', side: 'Arc cards now show the title next to every video.', grid: 'Arc cards now show every video.' })[key], true);
  };
  return (
    <Panel icon={LayoutGrid} title="Arc cards look" sub="Choose how the story arcs appear for everyone. You can switch any time.">
      <div className="aas" role="radiogroup" aria-label="Arc cards look">
        {OPTIONS.map((o) => (
          <button key={o.key} type="button" role="radio" aria-checked={current === o.key} className={`aas-opt${current === o.key ? ' on' : ''}`} disabled={busy} onClick={() => pick(o.key)}>
            <span className={`aas-pv ${o.key}`} aria-hidden="true">
              {o.key === 'grid'
                ? (<><i className="t" /><b /><b /><b /><b /></>)
                : o.key === 'side'
                  ? (<><i className="l1" /><i className="l2" /><i className="l3" /><b /><b /><b /><b /></>)
                  : (<><b /><b /><b /><b /><i className="l1" /><i className="l2" /><i className="l3" /></>)}
            </span>
            <strong>{o.title}{current === o.key && <em>In use</em>}</strong>
            <small>{o.sub}</small>
          </button>
        ))}
      </div>
    </Panel>
  );
}
