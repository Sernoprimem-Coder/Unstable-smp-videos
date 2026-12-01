import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, Undo2 } from 'lucide-react';
import Button from '../components/common/Button';
import SearchInput from '../components/common/SearchInput';
import AdminRecordEditor from './AdminRecordEditor';
import { Modal } from './adminUi';
import { SCHEMAS, labelOf } from './adminSchema';
import { BASE_DATA } from '../services/archiveService';
import { deleteRecord, restoreRecord, saveRecord } from './adminOps';

// List + add / edit / remove for any kind of data except videos (those have their own screen).
export default function AdminCollection({ name, ov, lists, baseIds, commit, busy }) {
  const schema = SCHEMAS[name];
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);     // { rec, isNew }
  const [showRemoved, setShowRemoved] = useState(false);
  const [limit, setLimit] = useState(40);
  const col = ov.c[name];
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return lists[name].filter((r) => !n || `${labelOf(name, r)} ${r.id}`.toLowerCase().includes(n));
  }, [lists, name, q]);

  const usedBy = (id) => (name === 'arcs' ? lists.videos.filter((v) => (v.arcIds || []).includes(id)).length : 0);
  const onSave = async (rec) => {
    const isNew = editing.isNew;
    if (await commit(saveRecord(ov, name, rec, baseIds[name]), isNew ? 'Added. It is live now.' : 'Saved. It is live now.')) setEditing(null);
  };
  const remove = async (r) => {
    const n = usedBy(r.id);
    const msg = `Remove "${labelOf(name, r)}"?${n ? ` ${n} videos use this category. They stay, but lose it.` : ''}`;
    if (!window.confirm(msg)) return;
    let next = deleteRecord(ov, name, r.id, baseIds[name]);
    if (n) lists.videos.filter((v) => (v.arcIds || []).includes(r.id)).forEach((v) => { next = saveRecord(next, 'videos', { ...v, arcIds: v.arcIds.filter((a) => a !== r.id) }, baseIds.videos); });
    await commit(next, 'Removed. It is gone from the app now.');
  };
  const startNew = () => setEditing({ rec: schema.blank(), isNew: true });

  return (
    <section className="card stack">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <h3 className="card-title" style={{ margin: 0 }}>{schema.label} <span className="muted small">({lists[name].length})</span></h3>
        <div className="row" style={{ gap: 8 }}>
          {col.removed.length > 0 && <Button size="sm" icon={Undo2} onClick={() => setShowRemoved(true)}>Removed ({col.removed.length})</Button>}
          <Button variant="primary" icon={Plus} onClick={startNew}>New {schema.single}</Button>
        </div>
      </div>
      <SearchInput value={q} onChange={setQ} placeholder={`Search ${schema.label.toLowerCase()}`} />
      <div>
        {rows.slice(0, limit).map((r) => (
          <div key={r.id} className="adm-row">
            <div style={{ flex: '1 1 220px', minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>{labelOf(name, r)}</div>
              <div className="small muted">{schema.sub(r, lists)}{col.edited[r.id] ? ' · edited' : ''}{col.added.some((a) => a.id === r.id) ? ' · added by you' : ''}</div>
            </div>
            <Button size="sm" icon={Pencil} disabled={busy} onClick={() => setEditing({ rec: r, isNew: false })}>Edit</Button>
            <Button size="sm" icon={Trash2} disabled={busy} onClick={() => remove(r)}>Remove</Button>
          </div>
        ))}
        {!rows.length && <p className="muted small">Nothing found.</p>}
        {rows.length > limit && <div style={{ paddingTop: 10 }}><Button onClick={() => setLimit(limit + 40)}>Show more ({rows.length - limit} left)</Button></div>}
      </div>
      {editing && <AdminRecordEditor name={name} schema={schema} initial={editing.rec} isNew={editing.isNew} lists={lists} busy={busy} onSave={onSave} onClose={() => setEditing(null)} />}
      {showRemoved && (
        <Modal title={`Removed ${schema.label.toLowerCase()}`} onClose={() => setShowRemoved(false)}>
          {col.removed.map((id) => {
            const base = BASE_DATA[name].find((r) => r.id === id);
            return (
              <div key={id} className="adm-row">
                <span style={{ flex: 1 }}>{base ? labelOf(name, base) : id}</span>
                <Button size="sm" icon={Undo2} disabled={busy} onClick={() => commit(restoreRecord(ov, name, id), 'Restored.')}>Restore</Button>
              </div>
            );
          })}
          {!col.removed.length && <p className="muted small">Nothing removed.</p>}
        </Modal>
      )}
    </section>
  );
}
