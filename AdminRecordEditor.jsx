import { useEffect, useRef, useState } from 'react';
import { Code2, Save, SlidersHorizontal } from 'lucide-react';
import Button from '../components/common/Button';
import { Modal, TagsInput, IdsPicker, RelationsInput, SourcesInput, Toggle, field, labelStyle, assetUrl } from './adminUi';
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
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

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
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveRef.current(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  const close = () => { if (!dirty || window.confirm('Close without saving your changes?')) onClose(); };

  const input = (f) => {
    const v = draft[f.k];
    switch (f.type) {
      case 'textarea': return <textarea style={{ ...field, minHeight: (f.rows || 3) * 24, resize: 'vertical' }} value={v || ''} onChange={(e) => set(f.k, e.target.value)} />;
      case 'date': return <input style={field} type="date" value={v || ''} onChange={(e) => set(f.k, e.target.value)} />;
      case 'number': return <input style={field} type="number" value={v ?? ''} onChange={(e) => set(f.k, e.target.value === '' ? undefined : Number(e.target.value))} />;
      case 'bool': return <Toggle checked={v} onChange={(x) => set(f.k, x)} label={v ? 'Yes' : 'No'} />;
      case 'tags': return <TagsInput value={v} onChange={(x) => set(f.k, x)} />;
      case 'ids': return <IdsPicker value={v} options={options(f.ref)} onChange={(x) => set(f.k, x)} />;
      case 'relations': return <RelationsInput value={v} options={options(f.ref)} onChange={(x) => set(f.k, x)} />;
      case 'sources': return <SourcesInput value={v} onChange={(x) => set(f.k, x)} />;
      case 'image': return (
        <div style={{ display: 'grid', gap: 8 }}>
          <input style={field} value={v || ''} placeholder="https://… or a file like avatars/name.png" onChange={(e) => set(f.k, e.target.value)} />
          {v && <div className="adm-preview"><img src={assetUrl(v)} alt="" onError={(e) => { e.currentTarget.style.opacity = 0.25; }} /><span className="adm-meta">Preview</span></div>}
        </div>
      );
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
    <Modal
      title={`${isNew ? 'New' : 'Edit'} ${schema.single}`}
      onClose={close}
      footer={(
        <>
          <Button variant="primary" icon={Save} disabled={busy} onClick={save}>{busy ? 'Saving…' : isNew ? 'Add' : 'Save changes'}</Button>
          <Button onClick={close}>Cancel</Button>
          {err && <span role="alert" className="small" style={{ color: 'var(--danger)', flex: '1 1 200px' }}>{err}</span>}
          {!err && dirty && <span className="adm-meta" style={{ marginLeft: 'auto' }}>Unsaved changes · Ctrl+S</span>}
        </>
      )}
    >
      <div className="adm-seg" style={{ justifySelf: 'start' }}>
        <button type="button" className={mode === 'form' ? 'on' : ''} onClick={() => (mode === 'json' ? toForm() : null)}><SlidersHorizontal size={14} />Form</button>
        <button type="button" className={mode === 'json' ? 'on' : ''} onClick={() => (mode === 'form' ? toJson() : null)}><Code2 size={14} />Raw JSON (everything)</button>
      </div>
      {mode === 'form' ? (
        <div className="adm-fgrid">
          {schema.fields.map((f, i) => (f.section
            ? <div key={`s${i}`} className="adm-sec">{f.section}</div>
            : <div key={f.k} className={f.full || ['textarea', 'ids', 'tags', 'relations', 'sources', 'image'].includes(f.type) ? 'full' : ''} style={labelStyle}><span>{f.label}</span>{input(f)}</div>))}
          <div className="adm-sec">Advanced</div>
          <div className="full" style={labelStyle}>
            <span>Id (the name used inside the app{isNew ? '' : ', cannot change'})</span>
            <input style={field} value={draft.id || ''} disabled={!isNew} onChange={(e) => { setIdTouched(true); setDraft((p) => ({ ...p, id: slug(e.target.value) || e.target.value })); }} />
          </div>
        </div>
      ) : (
        <textarea style={{ ...field, minHeight: 420, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 13 }} spellCheck={false} value={raw} onChange={(e) => setRaw(e.target.value)} />
      )}
    </Modal>
  );
}
