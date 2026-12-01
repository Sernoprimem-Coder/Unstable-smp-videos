import { useState } from 'react';
import { Save } from 'lucide-react';
import Button from '../components/common/Button';
import { Modal, TagsInput, IdsPicker, field, labelStyle } from './adminUi';
import { labelOf } from './adminSchema';
import { slug, uniqueId } from './adminOps';

// One form for every kind of data. "Raw JSON" shows the whole record, so even fields the form does not list can be changed.
export default function AdminRecordEditor({ name, schema, initial, isNew, lists, onSave, onClose, busy }) {
  const [draft, setDraft] = useState(() => JSON.parse(JSON.stringify(initial)));
  const [mode, setMode] = useState('form');
  const [raw, setRaw] = useState('');
  const [err, setErr] = useState('');
  const [idTouched, setIdTouched] = useState(!isNew || name === 'videos');
  const titleKey = schema.title;

  const set = (k, v) => setDraft((p) => {
    const n = { ...p, [k]: v };
    if (!idTouched && k === titleKey) n.id = uniqueId(slug(v), new Set((lists[name] || []).map((r) => r.id)));
    return n;
  });
  const options = (ref) => (lists[ref] || []).map((r) => ({ id: r.id, label: labelOf(ref, r) }));

  const toJson = () => { setRaw(JSON.stringify(draft, null, 2)); setErr(''); setMode('json'); };
  const toForm = () => {
    try {
      const o = JSON.parse(raw);
      if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('it must be one { } object');
      setDraft(o); setErr(''); setMode('form');
    } catch (e) { setErr(`The JSON has a mistake: ${e.message}`); }
  };
  const save = () => {
    let rec = draft;
    if (mode === 'json') {
      try { rec = JSON.parse(raw); } catch (e) { setErr(`The JSON has a mistake: ${e.message}`); return; }
    }
    const id = String(rec.id || '').trim();
    if (schema.titleRequired !== false && !String(rec[titleKey] || '').trim()) { setErr('Fill in the name or title first.'); return; }
    if (!id) { setErr('The id is empty.'); return; }
    if (isNew && (lists[name] || []).some((r) => r.id === id)) { setErr('That id is already used. Change it.'); return; }
    setErr('');
    onSave({ ...rec, id });
  };

  const input = (f) => {
    const v = draft[f.k];
    switch (f.type) {
      case 'textarea': return <textarea style={{ ...field, minHeight: (f.rows || 4) * 22 }} value={v || ''} onChange={(e) => set(f.k, e.target.value)} />;
      case 'date': return <input style={field} type="date" value={v || ''} onChange={(e) => set(f.k, e.target.value)} />;
      case 'number': return <input style={field} type="number" value={v ?? ''} onChange={(e) => set(f.k, e.target.value === '' ? undefined : Number(e.target.value))} />;
      case 'bool': return <label style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--text)' }}><input type="checkbox" checked={!!v} onChange={(e) => set(f.k, e.target.checked)} />Yes</label>;
      case 'tags': return <TagsInput value={v} onChange={(x) => set(f.k, x)} />;
      case 'ids': return <IdsPicker value={v} options={options(f.ref)} onChange={(x) => set(f.k, x)} />;
      case 'ref': return (
        <select style={field} value={v || ''} onChange={(e) => set(f.k, e.target.value)}>
          <option value="">— none —</option>
          {options(f.ref).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      );
      default: return <input style={field} value={v || ''} onChange={(e) => set(f.k, e.target.value)} />;
    }
  };

  return (
    <Modal title={`${isNew ? 'New' : 'Edit'} ${schema.single}`} onClose={onClose} wide>
      <div className="row" style={{ gap: 8 }}>
        <Button size="sm" active={mode === 'form'} onClick={() => (mode === 'json' ? toForm() : null)}>Form</Button>
        <Button size="sm" active={mode === 'json'} onClick={() => (mode === 'form' ? toJson() : null)}>Raw JSON (everything)</Button>
      </div>
      {mode === 'form' ? (
        <div className="stack" style={{ gap: 12 }}>
          {schema.fields.map((f) => (
            <div key={f.k} style={labelStyle}><span>{f.label}</span>{input(f)}</div>
          ))}
          <div style={labelStyle}>
            <span>Id (the name used inside the app{isNew ? '' : ', cannot change'})</span>
            <input style={field} value={draft.id || ''} disabled={!isNew} onChange={(e) => { setIdTouched(true); setDraft((p) => ({ ...p, id: slug(e.target.value) || e.target.value })); }} />
          </div>
        </div>
      ) : (
        <textarea style={{ ...field, minHeight: 320, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 13 }} spellCheck={false} value={raw} onChange={(e) => setRaw(e.target.value)} />
      )}
      {err && <p role="alert" className="small" style={{ color: 'var(--danger)' }}>{err}</p>}
      <div className="row" style={{ gap: 8 }}>
        <Button variant="primary" icon={Save} disabled={busy} onClick={save}>{isNew ? 'Add' : 'Save changes'}</Button>
        <Button onClick={onClose}>Cancel</Button>
      </div>
    </Modal>
  );
}
