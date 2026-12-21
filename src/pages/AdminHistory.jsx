import { useState } from 'react';
import { Film, History as HistoryIcon, Redo2, RotateCcw, Undo2 } from 'lucide-react';
import Button from '../components/common/Button';
import { Empty, Panel } from './adminUi';
import { describe } from '../services/adminHistory';

const HCSS = `
.adm-hrow { display: flex; align-items: flex-start; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--border); }
.adm-hrow:last-child { border-bottom: 0; }
.adm-hrow .ic { flex: none; width: 36px; height: 36px; display: grid; place-items: center; border-radius: 12px; background: var(--elevated); color: var(--gold-bright); }
.adm-hrow.undone .ic { color: var(--text-2, var(--text)); }
.adm-hrow .tx { flex: 1; min-width: 0; }
.adm-hrow .tx b { display: block; font-weight: 700; line-height: 1.35; overflow-wrap: anywhere; }
.adm-hrow.undone .tx b { text-decoration: line-through; opacity: .6; }
.adm-hrow .tx small { display: block; margin-top: 2px; font-size: .78rem; opacity: .75; overflow-wrap: anywhere; }
.adm-hrow .tx em { font-style: normal; font-size: .72rem; margin-inline-start: 8px; padding: 1px 8px; border-radius: 999px; background: rgba(255,255,255,.1); }
.adm-hrow .when { font-size: .75rem; opacity: .65; margin-top: 4px; }
.adm-hbtn { flex: none; align-self: center; }
`;
const ago = (t) => {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};

// Owner tools > History: every change you saved, newest first, each with Undo (and Redo once undone); and a button that puts ALL videos back.
export default function AdminHistory({ ov, busy, titleOf, singular, onUndo, onRedo, onResetVideos }) {
  const [more, setMore] = useState(false);
  const all = [...(ov.history || [])].reverse();
  const shown = more ? all : all.slice(0, 40);
  const v = ov.c.videos; const videoChanges = v.added.length + v.removed.length + Object.keys(v.edited).length;
  return (
    <>
      <style>{HCSS}</style>
      <Panel icon={Film} title="Put all videos back" sub="Goes back to the videos exactly as they were before you changed anything: arcs, titles, new and removed videos. You can still undo this from the list below.">
        <Button icon={RotateCcw} disabled={busy || !videoChanges} onClick={onResetVideos}>{videoChanges ? `Reset all videos (${videoChanges} changes)` : 'Videos are already original'}</Button>
      </Panel>
      <Panel icon={HistoryIcon} title="Every change you made" sub={all.length ? `${all.length} saved. Press Undo to take one back as if you never did it.` : undefined}>
        {!all.length && <Empty icon={HistoryIcon} title="Nothing yet">Each change you save from now on is listed here with an Undo button.</Empty>}
        {shown.map((h) => {
          const lines = describe(h, titleOf, singular);
          const first = lines[0] || h.msg || 'Change';
          return (
            <div key={h.id} className={`adm-hrow${h.undone ? ' undone' : ''}`}>
              <span className="ic" aria-hidden="true">{h.undone ? <Undo2 size={18} /> : <HistoryIcon size={18} />}</span>
              <div className="tx">
                <b>{first}{lines.length > 1 ? <em>+{lines.length - 1} more</em> : null}{h.undone ? <em>Undone</em> : null}</b>
                {lines.slice(1, 5).map((l, i) => <small key={i}>{l}</small>)}
                {lines.length > 5 && <small>…and {lines.length - 5} more</small>}
                <div className="when" title={new Date(h.t).toLocaleString()}>{ago(h.t)} · {new Date(h.t).toLocaleString()}</div>
              </div>
              {h.undone
                ? <Button className="adm-hbtn" size="sm" icon={Redo2} disabled={busy} onClick={() => onRedo(h.id)}>Redo</Button>
                : <Button className="adm-hbtn" size="sm" icon={Undo2} disabled={busy} onClick={() => onUndo(h.id)}>Undo</Button>}
            </div>
          );
        })}
        {all.length > 40 && !more && <Button onClick={() => setMore(true)}>Show all {all.length}</Button>}
      </Panel>
    </>
  );
}
