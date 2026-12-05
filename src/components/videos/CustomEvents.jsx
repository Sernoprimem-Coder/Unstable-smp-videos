import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import useCustomMoments from '../../hooks/useCustomMoments';
import useT from '../../hooks/useT';
import { VALID } from './MomentTimeEditor';
import TimeChip from './TimeChip';

const startOf = (time) => String(time || '').split(/\s*[-–]\s*/)[0].split(':').reduce((a, n) => a * 60 + (parseInt(n, 10) || 0), 0);
const pretty = (time) => String(time || '').replace(/\s*-\s*/, ' – ');

// Your own events for a video: a name and (optionally) where it happens, like 3:23-3:44.
export default function CustomEvents({ videoId, hasOfficial }) {
  const t = useT();
  const { list, add, update, remove } = useCustomMoments(videoId);
  const [form, setForm] = useState(null); // null | { id?, name, time }
  const [bad, setBad] = useState('');
  const sorted = [...list].sort((a, b) => startOf(a.time) - startOf(b.time));

  const submit = (e) => {
    e.preventDefault();
    const name = form.name.trim(); const time = form.time.trim().replace(/\s*[-–]\s*/, '-');
    if (!name) { setBad('name'); return; }
    if (time && !VALID.test(time)) { setBad('time'); return; }
    if (form.id) update(form.id, { name, time }); else add(name, time);
    setForm(null); setBad('');
  };

  return (
    <div className="stack custom-events">
      {sorted.length > 0 && hasOfficial && <span className="muted small">{t('My events')}</span>}
      {sorted.length > 0 && (
        <ul className="stack list-plain">
          {sorted.map((ev) => (
            <li key={ev.id} className="bm-line">
              <span className="ce-name">{ev.name}</span>
              {ev.time && <TimeChip videoId={videoId} seconds={startOf(ev.time)} label={pretty(ev.time)} />}
              <button type="button" className="icon-btn ce-btn" aria-label={t('Edit event')} onClick={() => { setForm({ id: ev.id, name: ev.name, time: ev.time || '' }); setBad(''); }}><Pencil size={14} aria-hidden="true" /></button>
              <button type="button" className="icon-btn ce-btn" aria-label={t('Delete event')} onClick={() => remove(ev.id)}><Trash2 size={14} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
      {form ? (
        <form className="mm-edit-form ce-form" onSubmit={submit}>
          <input autoFocus value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setBad(''); }} placeholder={t('Event name')} aria-label={t('Event name')} aria-invalid={bad === 'name'} style={{ width: 220 }} />
          <input dir="ltr" value={form.time} onChange={(e) => { setForm({ ...form, time: e.target.value }); setBad(''); }} placeholder="3:23-3:44" aria-label={t('Moment time in the video')} aria-invalid={bad === 'time'} />
          <button type="submit" className="btn btn-sm btn-primary">{t('Save')}</button>
          <button type="button" className="btn btn-sm" onClick={() => { setForm(null); setBad(''); }}>{t('Cancel')}</button>
          {bad === 'name' && <span className="mm-bad">{t('Write a name for the event')}</span>}
          {bad === 'time' && <span className="mm-bad">{t('Use a format like 3:23-3:44')}</span>}
        </form>
      ) : (
        <button type="button" className="mm-edit" onClick={() => { setForm({ name: '', time: '' }); setBad(''); }}><Plus size={12} aria-hidden="true" />{t('Add event')}</button>
      )}
    </div>
  );
}
