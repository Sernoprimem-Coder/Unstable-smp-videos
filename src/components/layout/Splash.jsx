import { useEffect, useState } from 'react';
import { APP_CONFIG } from '../../app/AppConfig';

const KEY = 'ua:splash-seen';
const canShow = () => {
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    return !sessionStorage.getItem(KEY);
  } catch { return false; }
};

// Short branded intro, once per browser session (so it plays when the app is opened, not on every page).
export default function Splash() {
  const [phase, setPhase] = useState(() => (canShow() ? 'show' : 'gone'));
  useEffect(() => {
    if (phase !== 'show') return undefined;
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    const hide = setTimeout(() => setPhase('hide'), 1000);
    const done = setTimeout(() => setPhase('gone'), 1500);
    return () => { clearTimeout(hide); clearTimeout(done); };
  }, [phase]);
  if (phase === 'gone') return null;
  return (
    <div className={`splash${phase === 'hide' ? ' is-hiding' : ''}`} aria-hidden="true">
      <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width="96" height="96" />
      <strong>{APP_CONFIG.name}</strong>
      <span className="splash-bar"><span /></span>
    </div>
  );
}
