import { useEffect, useState } from 'react';
import { StickyNote } from 'lucide-react';
import useLocalStorage from '../../hooks/useLocalStorage';
import useT from '../../hooks/useT';
import { APP_CONFIG } from '../../app/AppConfig';

// Personal notes / "what happened" summary written by you, saved only on this device (included in backups).
export default function VideoNotes({ video }) {
  const t = useT();
  const [notes, setNotes] = useLocalStorage(APP_CONFIG.storageKeys.notes, {});
  const saved = notes[video.id] || '';
  const [text, setText] = useState(saved);
  useEffect(() => { setText(notes[video.id] || ''); }, [video.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const commit = () => setNotes((n) => { const next = { ...n }; if (text.trim()) next[video.id] = text; else delete next[video.id]; return next; });
  return (
    <section className="card stack video-notes">
      <h3 className="card-title"><StickyNote size={18} aria-hidden="true" />{t('My notes: what happened')}</h3>
      <p className="muted small">{t('Write your own summary of this video. It is saved on this device only.')}</p>
      <textarea className="notes-input" value={text} onChange={(e) => setText(e.target.value)} onBlur={commit} rows={5} placeholder={t('Write what happened in this video...')} />
      <span className="summary-note">{saved && saved === text ? t('Saved') : text !== saved ? t('Saving when you tap outside...') : ''}</span>
    </section>
  );
}
