import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Languages, Flag, EyeOff, HardDrive, Smartphone, Upload, Trash2, CheckCircle2, Palette, Type, LayoutGrid, RefreshCw, Info, Wifi, WifiOff, Bell, BellOff } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/common/Button';
import useT from '../hooks/useT';
import usePwa from '../hooks/usePwa';
import useSettings from '../hooks/useSettings';
import useArchive from '../hooks/useArchive';
import { ACCENTS, SKIES } from '../context/SettingsContext';
import useFavorites from '../hooks/useFavorites';
import useWatchHistory from '../hooks/useWatchHistory';
import useNewVideoNotifications from '../hooks/useNewVideoNotifications';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { APP_CONFIG } from '../app/AppConfig';
import T from '../components/common/T';
import CreatorChoices from '../components/pwa/CreatorChoices';

const BACKUP_KEYS = () => Object.values(APP_CONFIG.storageKeys);

function Steps({ platform }) {
  const { iOS, android, safariDesktop, firefox } = platform;
  if (iOS) return (<ol className="steps"><li>Open this page in <strong>Safari</strong>.</li><li>Tap the <strong>Share</strong> button.</li><li>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li></ol>);
  if (android) return (<ol className="steps"><li>Open this page in <strong>Chrome</strong>.</li><li>Tap the <strong>⋮</strong> menu.</li><li>Choose <strong><T>Install app</T></strong> (or <strong><T>Add to Home screen</T></strong>).</li></ol>);
  if (safariDesktop) return (<ol className="steps"><li>In Safari choose <strong>File → Add to Dock</strong>.</li></ol>);
  if (firefox) return (<p className="secondary small">Firefox on desktop can't install web apps. Open this page in Chrome or Edge, or bookmark it.</p>);
  return (<ol className="steps"><li>Open this page in <strong>Chrome</strong> or <strong>Edge</strong>.</li><li>Click the <strong>install icon</strong> at the right of the address bar, or open the browser menu.</li><li>Choose <strong><T>Install Unstable Archive</T></strong>.</li></ol>);
}

export default function SettingsPage() {
  useDocumentTitle('Install & settings');
  const { canInstall, installed, install, platform } = usePwa();
  const { spoilerMode, setSpoilerMode, language, setLanguage, accent, textSize, sky, setSetting } = useSettings();
  const { online } = usePwa();
  const notif = useNewVideoNotifications();
  const [testLater, setTestLater] = useState(false);
  const { stats } = useArchive();
  const [view, setViewState] = useState(() => { try { return JSON.parse(localStorage.getItem(APP_CONFIG.storageKeys.view)) || 'grid'; } catch { return 'grid'; } });
  const setView = (v) => { setViewState(v); try { localStorage.setItem(APP_CONFIG.storageKeys.view, JSON.stringify(v)); } catch { /* ignore */ } };
  const refreshApp = async () => {
    try {
      const regs = await navigator.serviceWorker?.getRegistrations?.();
      await Promise.all((regs || []).map((r) => r.unregister()));
      const keys = await caches?.keys?.();
      await Promise.all((keys || []).map((k) => caches.delete(k)));
    } catch { /* ignore */ }
    window.location.reload();
  };
  const t = useT();
  const { favorites } = useFavorites();
  const { history } = useWatchHistory();
  const [params] = useSearchParams();
  const fileRef = useRef(null);
  const [msg, setMsg] = useState('');
  const watched = history ? Object.values(history).filter((h) => h.watched).length : 0;

  const exportBackup = () => {
    const data = { app: 'unstable-archive', version: 1, exportedAt: new Date().toISOString(), data: {} };
    BACKUP_KEYS().forEach((k) => { try { const v = localStorage.getItem(k); if (v !== null) data.data[k] = JSON.parse(v); } catch { /* skip */ } });
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `unstable-archive-backup-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    setMsg('Backup downloaded.');
  };
  const importBackup = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.app !== 'unstable-archive' || typeof parsed.data !== 'object') throw new Error('not a backup');
      const allowed = new Set(BACKUP_KEYS());
      Object.entries(parsed.data).forEach(([k, v]) => { if (allowed.has(k)) localStorage.setItem(k, JSON.stringify(v)); });
      setMsg('Backup restored. Reloading…');
      setTimeout(() => window.location.reload(), 600);
    } catch { setMsg('That file is not a valid Unstable Archive backup.'); }
  };
  const clearAll = () => {
    if (!window.confirm('Delete all favorites, watch progress and settings on this device?')) return;
    BACKUP_KEYS().forEach((k) => localStorage.removeItem(k));
    window.location.reload();
  };

  return (
    <PageContainer title="Install & settings" description="Install the archive as an app, control spoilers and back up your progress.">
      <div className="stack settings">
        <section className="card stack" id="install">
          <h3 className="card-title"><Smartphone size={18} aria-hidden="true" />{t('Install the app')}</h3>
          <p className="secondary">Get an Unstable Archive icon on your phone, tablet or computer. It opens full screen, keeps your favorites and progress, and pages you have visited still load without internet.</p>
          {installed ? <p className="ok"><CheckCircle2 size={16} aria-hidden="true" /> Installed. You are running the app.</p>
            : canInstall ? <div><Button variant="primary" icon={Download} onClick={install}><T>Install app</T></Button></div>
              : <p className="muted small"><T>Your browser did not offer a one-tap install. Use the steps below.</T></p>}
          {!installed && (
            <details open={params.get('how') === '1' || !canInstall}>
              <summary><T>How to install on my device</T></summary>
              <Steps platform={platform} />
            </details>
          )}
        </section>

        <section className="card stack">
          <h3 className="card-title"><EyeOff size={18} aria-hidden="true" />{t('Spoiler mode')}</h3>
          <p className="secondary">Blurs video titles and thumbnails while you catch up. Tap or hover a card to reveal it. YouTube itself may still show spoilers.</p>
          <label className="switch-row">
            <span>{spoilerMode ? 'On' : 'Off'}</span>
            <input type="checkbox" role="switch" checked={!!spoilerMode} onChange={(e) => setSpoilerMode(e.target.checked)} aria-label="Spoiler mode" />
            <span className="switch" aria-hidden="true" />
          </label>
        </section>

        <section className="card stack">
          <h3 className="card-title"><Bell size={18} aria-hidden="true" />{t('New video notifications')}</h3>
          <p className="secondary">{t('Get a notification with the video name, who uploaded it and its picture when a new video comes out.')}</p>
          {!notif.supported ? <p className="muted small">{t('This browser does not support notifications.')}</p> : (
            <>
              {notif.permission === 'denied' && <p className="muted small">{t('Notifications are blocked in your browser settings for this site.')}</p>}
              <div className="row">
                {notif.on
                  ? <Button icon={BellOff} onClick={notif.disable}>{t('Turn off notifications')}</Button>
                  : <Button variant="primary" icon={Bell} onClick={notif.enable}>{t('Turn on notifications')}</Button>}
                {notif.on && <Button onClick={notif.test}>{t('Send a test notification')}</Button>}
                {notif.on && <Button onClick={() => { notif.testLater(); setTestLater(true); setTimeout(() => setTestLater(false), 8000); }}>{t('Send a test in 1 minute')}</Button>}
              </div>
              {notif.on && notif.push && <CreatorChoices />}
              {testLater && <p className="small gold" role="status">{t('A test notification will arrive in 1 minute. You can close the app now, but keep your browser open.')}</p>}
              <p className="small gold" role="status">{notif.on ? t('Notifications are on.') : t('Notifications are off.')}</p>
              <p className="muted small">{notif.push ? t('You get the notification even when the app is closed. On iPhone, install the app to your home screen first.') : t('The app checks for new videos whenever it is open, and in the background when your browser allows it (installed app on Android). On iPhone, install the app first.')}</p>
            </>
          )}
        </section>

        <section className="card stack">
          <h3 className="card-title"><Languages size={18} aria-hidden="true" />{t('Language')}</h3>
          <div className="row">
            <button type="button" className={`chip${language !== 'ar' ? ' is-active' : ''}`} onClick={() => setLanguage('en')}><T>English</T></button>
            <button type="button" className={`chip${language === 'ar' ? ' is-active' : ''}`} onClick={() => setLanguage('ar')}>العربية</button>
          </div>
        </section>

        <section className="card stack">
          <h3 className="card-title"><Palette size={18} aria-hidden="true" />{t('Appearance')}</h3>
          <p className="secondary">{t('Pick the accent color used for buttons, highlights and icons.')}</p>
          <div className="row swatches" role="radiogroup" aria-label={t('Accent color')}>
            {Object.entries(ACCENTS).map(([key, [c]]) => (
              <button key={key} type="button" role="radio" aria-checked={accent === key} aria-label={key} className={`swatch${accent === key ? ' is-active' : ''}`} style={{ background: c }} onClick={() => setSetting('accent', key)} />
            ))}
          </div>
          <h3 className="card-title sub"><Palette size={16} aria-hidden="true" />{t('Sky theme')}</h3>
          <p className="secondary small">{t('Changes the background: stars, glow and colors. Colors from unstable-atlas/timeline.')}</p>
          <div className="row" role="radiogroup" aria-label={t('Sky theme')}>
            {Object.entries(SKIES).map(([key, s]) => (
              <button key={key} type="button" role="radio" aria-checked={sky === key} className={`chip sky-chip${sky === key ? ' is-active' : ''}`} onClick={() => setSetting('sky', key)}>
                <span className="sky-dot" style={{ background: s.sky ? `linear-gradient(135deg, ${s.sky[0]}, rgb(${s.neb[0]}))` : 'var(--elevated)' }} aria-hidden="true" />{t(s.name)}
              </button>
            ))}
          </div>
          <h3 className="card-title sub"><Type size={16} aria-hidden="true" />{t('Text size')}</h3>
          <div className="row">
            {[['sm', 'Small'], ['md', 'Normal'], ['lg', 'Large'], ['xl', 'Extra large']].map(([k, label]) => (
              <button key={k} type="button" className={`chip${textSize === k ? ' is-active' : ''}`} onClick={() => setSetting('textSize', k)}>{t(label)}</button>
            ))}
          </div>
        </section>

        <section className="card stack">
          <h3 className="card-title"><LayoutGrid size={18} aria-hidden="true" />{t('Browsing')}</h3>
          <p className="secondary">{t('How video lists are shown by default.')}</p>
          <div className="row">
            <button type="button" className={`chip${view !== 'list' ? ' is-active' : ''}`} onClick={() => setView('grid')}>{t('Grid view')}</button>
            <button type="button" className={`chip${view === 'list' ? ' is-active' : ''}`} onClick={() => setView('list')}>{t('List view')}</button>
          </div>
        </section>

        <section className="card stack">
          <h3 className="card-title"><HardDrive size={18} aria-hidden="true" /><T>Your data</T></h3>
          <p className="secondary">Favorites and progress are stored only on this device. {favorites.length} favorites, {watched} watched videos.</p>
          <div className="row">
            <Button icon={Download} onClick={exportBackup}><T>Export backup</T></Button>
            <Button icon={Upload} onClick={() => fileRef.current?.click()}><T>Import backup</T></Button>
            <Button icon={Trash2} onClick={clearAll}><T>Clear all</T></Button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importBackup} />
          </div>
          {msg && <p className="small gold" role="status">{msg}</p>}
        </section>
        <section className="card stack">
          <h3 className="card-title"><Info size={18} aria-hidden="true" />{t('About this app')}</h3>
          <ul className="list-plain about-list">
            <li>{stats.videos} {t('videos')} · {stats.arcs} {t('arcs')} · {stats.characters} {t('Characters')}</li>
            <li>{online ? <Wifi size={14} aria-hidden="true" /> : <WifiOff size={14} aria-hidden="true" />} {online ? t('Online') : t('Offline')} · {installed ? t('Installed') : t('Running in the browser')}</li>
          </ul>
          <p className="secondary small">Episode summaries and character descriptions come from the <a className="link" href="https://unstable-universe-mc.fandom.com/wiki/Unstable_Universe_Wiki" target="_blank" rel="noreferrer noopener">Unstable Universe Wiki</a> (CC BY-SA 3.0) through the community project <a className="link" href="https://github.com/unstable-atlas/timeline" target="_blank" rel="noreferrer noopener">unstable-atlas/timeline</a>. Thumbnails and videos belong to their creators.</p>
          <p className="secondary">{t('If something looks outdated or broken, refresh the app. Your favorites, progress and settings are kept.')}</p>
          <div><Button icon={RefreshCw} onClick={refreshApp}>{t('Refresh app and clear cache')}</Button></div>
        </section>
        <section className="card stack">
          <h3 className="card-title"><Flag size={18} aria-hidden="true" />{t('Report a correction')}</h3>
          <p className="secondary">Spotted a wrong title, arc or date? Open an issue and it will be fixed in the data.</p>
          <div><Button href={`https://github.com/${APP_CONFIG.repo.owner}/${APP_CONFIG.repo.name}/issues/new`}>{t('Report a correction')}</Button></div>
        </section>
      </div>
    </PageContainer>
  );
}
