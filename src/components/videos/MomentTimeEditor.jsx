import { useState } from 'react';
import { Clock, Pencil, Plus } from 'lucide-react';
import useT from '../../hooks/useT';

const TIME = String.raw`\d{1,2}(?::\d{2}){1,2}`;
export const VALID = new RegExp(String.raw`^${TIME}(\s*[-–]\s*${TIME})?$`);

// Small control under a moment: type where it happens in the video, like 3:23-3:44.
export default function MomentTimeEditor({ current, onSave }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  const start = () => { setText(current || ''); setBad(false); setOpen(true); };
  const submit = (e) => {
    e.preventDefault();
    const v = text.trim();
    if (v && !VALID.test(v)) { setBad(true); return; }
    onSave(v.replace(/\s*[-–]\s*/, '-'));
    setOpen(false);
  };
  if (!open) {
    return (
      <button type="button" className="mm-edit" onClick={start}>
        {current ? <Pencil size={12} aria-hidden="true" /> : <Plus size={12} aria-hidden="true" />}
        {current ? t('Edit time') : t('Add time')}
      </button>
    );
  }
  return (
    <form className="mm-edit-form" onSubmit={submit}>
      <Clock size={14} aria-hidden="true" />
      <input autoFocus dir="ltr" value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} placeholder="3:23-3:44" aria-label={t('Moment time in the video')} aria-invalid={bad} />
      <button type="submit" className="btn btn-sm btn-primary">{t('Save')}</button>
      <button type="button" className="btn btn-sm" onClick={() => setOpen(false)}>{t('Cancel')}</button>
      {bad && <span className="mm-bad">{t('Use a format like 3:23-3:44')}</span>}
    </form>
  );
}
