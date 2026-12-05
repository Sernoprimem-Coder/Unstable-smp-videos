import { useState } from 'react';
import CreatorAvatar from '../creators/CreatorAvatar';
import useArchive from '../../hooks/useArchive';
import useSettings from '../../hooks/useSettings';
import useT from '../../hooks/useT';
import { chosenCreators, saveCreatorChoice } from '../../services/pushService';

const MESSAGES = {
  saving: 'Saving...',
  saved: 'Saved.',
  rejected: 'Your choice could not be saved yet, so you still get every creator.',
  failed: "Couldn't save. Check your connection and try again.",
};

export default function CreatorChoices() {
  const t = useT();
  const { language } = useSettings();
  const { creators } = useArchive();
  const [chosen, setChosen] = useState(chosenCreators);
  const [status, setStatus] = useState('');
  const isOn = (id) => !chosen || chosen.includes(id);

  const toggle = async (id) => {
    const next = creators.map((c) => c.id).filter((x) => (x === id ? !isOn(x) : isOn(x)));
    if (!next.length) return; // to get nothing, turn notifications off
    const value = next.length === creators.length ? null : next;
    setChosen(value);
    setStatus('saving');
    try { setStatus((await saveCreatorChoice(value, language)) ? 'saved' : 'rejected'); } catch { setStatus('failed'); }
  };

  return (
    <div className="stack">
      <p className="secondary small">{t('Notify me about videos from:')}</p>
      <div className="row" role="group" aria-label={t('Notify me about videos from:')}>
        {creators.map((c) => (
          <button key={c.id} type="button" className={`chip chip-creator${isOn(c.id) ? ' is-active' : ''}`} aria-pressed={isOn(c.id)} disabled={status === 'saving'} onClick={() => toggle(c.id)}>
            <CreatorAvatar creator={c} size={22} />{c.name}
          </button>
        ))}
      </div>
      {status && <p className="small gold" role="status">{t(MESSAGES[status])}</p>}
    </div>
  );
}
