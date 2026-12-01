import { useEffect, useMemo, useState } from 'react';
import { Copy, Inbox, Pencil, Plus, Search, Trash2, Undo2 } from 'lucide-react';
import Button from '../components/common/Button';
import AdminRecordEditor from './AdminRecordEditor';
import { Avatar, Empty, Modal, Panel } from './adminUi';
import { SCHEMAS, imageOf, labelOf } from './adminSchema';
import { BASE_DATA } from '../services/archiveService';
import { deleteRecord, restoreRecord, saveRecord, slug, uniqueId } from './adminOps';

// List + add / edit / remove for any kind of data except videos (those have their own screen).
export default function AdminCollection({ name, ov, lists, baseIds, commit, busy, openId, onOpened }) {
  const schema = SCHEMAS[name];
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState(null);     // { rec, isNew }
  const [showRemoved, setShowRemoved] = useState(false);
  const [limit, setLimit] = useState(40);
  const col = ov.c[name];
  const isMine = (r) => col.added.some((a) => a.id === r.id);
  const isEdited = (r) => !!col.edited[r.id];

  useEffect(() => {
    if (!openId) return;
    const rec = lists[name].find((r) => r.id === openId);
    if (rec) setEditing({ rec, isNew: false });
    onOpened?.();
  }, [openId]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return lists[name].filter((r) => {
      if (filter === 'mine' && !col.added.some((a) => a.id === r.id)) return false;
      if (filter === 'edited' && !col.edited[r.id]) return false;
      return !n || `${labelOf(name, r)} ${r.id}`.toLowerCase().includes(n);
    });
  }, [lists, name, q, filter, col]);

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
  const duplicate = (r) => {
    const copy = JSON.parse(JSON.stringify(r));
    const key = schema.title;
    if (copy[key]) copy[key] = `${copy[key]} (copy)`;
    copy.id = uniqueId(slug(copy[key] || r.id), new Set(lists[name].map((x) => x.id)));
    delete copy.autoAdded;
    setEditing({ rec: copy, isNew: true });
  };

  const mineCount = col.added.length;
  const editedCount = Object.keys(col.edited).length;
  const hasImage = ['characters', 'creators', 'maps'].includes(name);

  return (
    <Panel
      title={`${schema.label} · ${lists[name].length}`}
      actions={(
        <>
          {col.removed.length > 0 && <Button size="sm" icon={Undo2} onClick={() => setShowRemoved(true)}>Removed ({col.removed.length})</Button>}
          <Button variant="primary" icon={Plus} onClick={startNew}>New {schema.single}</Button>
        </>
      )}
    >
      <div className="adm-search">
        <Search size={17} aria-hidden="true" />
        <input className="adm-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${schema.label.toLowerCase()}…`} aria-label={`Search ${schema.label}`} />
      </div>
      <div className="adm-chips">
        <button type="button" className={`adm-pill${filter === 'all' ? ' on' : ''}`} onClick={() => setFilter('all')}>All</button>
        <button type="button" className={`adm-pill${filter === 'mine' ? ' on' : ''}`} onClick={() => setFilter('mine')}>Added by me ({mineCount})</button>
        <button type="button" className={`adm-pill${filter === 'edited' ? ' on' : ''}`} onClick={() => setFilter('edited')}>Edited by me ({editedCount})</button>
      </div>

      {rows.length > 0 && (
        <div className="adm-list">
          {rows.slice(0, limit).map((r) => (
            <div key={r.id} className="adm-item">
              {hasImage && <Avatar src={imageOf(name, r)} label={labelOf(name, r)} />}
              <div className="t">
                <b>{labelOf(name, r)}</b>
                <span>{schema.sub(r, lists) || r.id}</span>
              </div>
              {isMine(r) && <span className="adm-chip gold">added by you</span>}
              {isEdited(r) && <span className="adm-chip gold">edited</span>}
              <Button size="sm" icon={Pencil} disabled={busy} onClick={() => setEditing({ rec: r, isNew: false })} aria-label={`Edit ${labelOf(name, r)}`}>Edit</Button>
              <Button size="sm" icon={Copy} disabled={busy} onClick={() => duplicate(r)} aria-label="Duplicate" title="Duplicate" />
              <Button size="sm" icon={Trash2} disabled={busy} onClick={() => remove(r)} aria-label="Remove" title="Remove" />
            </div>
          ))}
        </div>
      )}
      {!rows.length && (
        <Empty icon={Inbox} title={lists[name].length ? 'Nothing found' : `No ${schema.label.toLowerCase()} yet`}>
          {lists[name].length ? 'Try other words or another filter.' : `Press “New ${schema.single}” to add the first one.`}
        </Empty>
      )}
      {rows.length > limit && <div><Button onClick={() => setLimit(limit + 40)}>Show more ({rows.length - limit} left)</Button></div>}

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
          {!col.removed.length && <Empty icon={Inbox} title="Nothing removed" />}
        </Modal>
      )}
    </Panel>
  );
}
