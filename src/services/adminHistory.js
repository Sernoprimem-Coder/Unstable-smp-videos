// Owner tools: a log of every change, each one undoable. Stored with the other owner changes (ov.history).
// An entry is { id, t, msg, ops, undone? }. Its ops are exactly what that save changed, so undoing it puts back what was there before,
// as if it had never been done, without touching edits made at other times.
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const col0 = () => ({ added: [], removed: [], edited: {} });
const MAX_ENTRIES = 250;
const MAX_BYTES = 850000;

export function diffOv(a, b) {
  const ops = [];
  const cols = new Set([...Object.keys(a?.c || {}), ...Object.keys(b?.c || {})]);
  cols.forEach((col) => {
    const A = a?.c?.[col] || col0(); const B = b?.c?.[col] || col0();
    const ia = new Map(A.added.map((r) => [r.id, r])); const ib = new Map(B.added.map((r) => [r.id, r]));
    ib.forEach((rec, id) => { if (!ia.has(id)) ops.push({ k: 'add', col, id, rec, present: true }); else if (!eq(ia.get(id), rec)) ops.push({ k: 'rec', col, id, b: ia.get(id), a: rec }); });
    ia.forEach((rec, id) => { if (!ib.has(id)) ops.push({ k: 'add', col, id, rec, present: false }); });
    const ra = new Set(A.removed); const rb = new Set(B.removed);
    rb.forEach((id) => { if (!ra.has(id)) ops.push({ k: 'rem', col, id, present: true }); });
    ra.forEach((id) => { if (!rb.has(id)) ops.push({ k: 'rem', col, id, present: false }); });
    new Set([...Object.keys(A.edited), ...Object.keys(B.edited)]).forEach((id) => {
      const fa = A.edited[id]; const fb = B.edited[id];
      new Set([...Object.keys(fa || {}), ...Object.keys(fb || {})]).forEach((f) => {
        if (f === 'id') return;
        const h1 = !!fa && f in fa; const h2 = !!fb && f in fb;
        if (h1 && h2 && eq(fa[f], fb[f])) return;
        ops.push({ k: 'ed', col, id, f, b: h1 ? { v: fa[f] } : null, a: h2 ? { v: fb[f] } : null });
      });
    });
  });
  if (a?.site?.arcStyle !== b?.site?.arcStyle) ops.push({ k: 'site', b: a?.site?.arcStyle, a: b?.site?.arcStyle });
  return ops;
}

// dir 'undo': put the "before" back (ops are applied last to first); dir 'redo': do it again.
export function applyOps(ov, ops, dir) {
  const o = JSON.parse(JSON.stringify(ov));
  const list = dir === 'undo' ? [...ops].reverse() : ops;
  list.forEach((op) => {
    if (op.k === 'site') { o.site = { ...(o.site || {}), arcStyle: dir === 'undo' ? op.b : op.a }; return; }
    const c = (o.c[op.col] = o.c[op.col] || col0());
    if (op.k === 'add') {
      const want = dir === 'redo' ? op.present : !op.present; const i = c.added.findIndex((r) => r.id === op.id);
      if (want && i < 0) c.added.push(op.rec); else if (!want && i >= 0) c.added.splice(i, 1);
    } else if (op.k === 'rec') {
      const i = c.added.findIndex((r) => r.id === op.id); const v = dir === 'undo' ? op.b : op.a; if (i >= 0) c.added[i] = v; else c.added.push(v);
    } else if (op.k === 'rem') {
      const want = dir === 'redo' ? op.present : !op.present; const i = c.removed.indexOf(op.id);
      if (want && i < 0) c.removed.push(op.id); else if (!want && i >= 0) c.removed.splice(i, 1);
    } else if (op.k === 'ed') {
      const t = dir === 'undo' ? op.b : op.a; const rec = c.edited[op.id] || { id: op.id };
      if (t) rec[op.f] = t.v; else delete rec[op.f];
      if (Object.keys(rec).some((k) => k !== 'id')) c.edited[op.id] = rec; else delete c.edited[op.id];
    }
  });
  return o;
}

// The next saved object with this save added to the log (nothing is logged when nothing changed). Kept small enough for one document.
export function addHistory(prev, next, msg) {
  const history = Array.isArray(prev?.history) ? prev.history : [];
  const ops = diffOv(prev, next);
  const out = { ...next, history: ops.length ? [...history, { id: `h${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, t: Date.now(), msg: msg || '', ops }].slice(-MAX_ENTRIES) : history };
  while (out.history.length > 1 && JSON.stringify(out).length > MAX_BYTES) out.history = out.history.slice(1);
  return out;
}

const FIELD = { arcIds: 'arcs', creatorId: 'creator', uploadDate: 'date', summaryId: 'summary', title: 'title', description: 'description', duration: 'length', tags: 'tags', thumbnail: 'picture' };
export const fieldName = (f) => FIELD[f] || f.replace(/([A-Z])/g, ' $1').toLowerCase();

// Human lines for an entry: [{ text }], with titleOf(col, id) and singular(col) supplied by the page.
export function describe(entry, titleOf, singular) {
  const lines = []; const edited = new Map();
  entry.ops.forEach((op) => {
    if (op.k === 'site') return lines.push(`Arc cards look: ${op.a} (was ${op.b})`);
    const s = singular(op.col); const name = `“${titleOf(op.col, op.id)}”`;
    if (op.k === 'add') lines.push(op.present ? `Added ${s} ${name}` : `Removed the new ${s} ${name}`);
    else if (op.k === 'rem') lines.push(op.present ? `Removed ${s} ${name}` : `Restored ${s} ${name}`);
    else if (op.k === 'rec') lines.push(`Edited the new ${s} ${name}`);
    else if (op.k === 'ed') { const key = `${op.col}:${op.id}`; if (!edited.has(key)) edited.set(key, { s, name, f: [] }); edited.get(key).f.push(fieldName(op.f)); }
  });
  edited.forEach(({ s, name, f }) => lines.push(`Edited ${s} ${name}: ${f.length > 5 ? 'everything' : f.join(', ')}`));
  return lines;
}
