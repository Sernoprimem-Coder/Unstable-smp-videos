// Pure helpers for the owner panel: they turn "the owner did X" into the next saved-changes object.
import { emptyCol } from '../services/adminService';

export const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export function uniqueId(base, taken) {
  const b = base || 'item';
  let id = b; let n = 2;
  while (taken.has(id)) id = `${b}-${n++}`;
  return id;
}

const withCol = (ov, name, fn) => ({ ...ov, c: { ...ov.c, [name]: fn(ov.c[name] || emptyCol()) } });

// baseIds = the ids that exist in the built-in data file. Built-in records are "edited" (merged over the original); new ones live in "added".
export function saveRecord(ov, name, rec, baseIds) {
  return withCol(ov, name, (c) => (baseIds.has(rec.id)
    ? { ...c, removed: c.removed.filter((x) => x !== rec.id), edited: { ...c.edited, [rec.id]: rec } }
    : { ...c, added: [...c.added.filter((v) => v.id !== rec.id), rec] }));
}
export function deleteRecord(ov, name, id, baseIds) {
  return withCol(ov, name, (c) => {
    if (baseIds.has(id)) {
      const { [id]: _gone, ...edited } = c.edited;
      return { ...c, removed: [...new Set([...c.removed, id])], edited };
    }
    return { ...c, added: c.added.filter((v) => v.id !== id) };
  });
}
export const restoreRecord = (ov, name, id) => withCol(ov, name, (c) => ({ ...c, removed: c.removed.filter((x) => x !== id) }));

export function changeSummary(ov) {
  return Object.entries(ov.c).map(([name, c]) => ({ name, added: c.added.length, edited: Object.keys(c.edited).length, removed: c.removed.length }))
    .filter((r) => r.added || r.edited || r.removed);
}
