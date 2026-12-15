import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell, CheckCircle2, Download, Eye, EyeOff, Flag, HardDrive, Info, Languages, LayoutGrid, Palette, RefreshCw, Smartphone, Sparkles, Trash2, Type, Upload, Gamepad2, Wind, Play, Wifi, WifiOff } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/common/Button';
import useT from '../hooks/useT';
import usePwa from '../hooks/usePwa';
import useSettings from '../hooks/useSettings';
import useArchive from '../hooks/useArchive';
import { ACCENTS, FONTS, SKIES } from '../context/SettingsContext';
import useFavorites from '../hooks/useFavorites';
import useWatchHistory from '../hooks/useWatchHistory';
import useNewVideoNotifications from '../hooks/useNewVideoNotifications';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { APP_CONFIG } from '../app/AppConfig';
import T from '../components/common/T';
import CreatorChoices from '../components/pwa/CreatorChoices';

const Group = ({ title, children }) => <section className="st-group"><h2>{title}</h2><div>{children}</div></section>;
const Row = ({ icon: Icon, color, title, sub, stack, children }) => (
  <div className={`st-row${stack ? ' stack' : ''}`}>
    <i style={{ background: color }}><Icon size={18} aria-hidden="true" /></i>
    <div className="st-text"><b>{title}</b>{sub && <small>{sub}</small>}</div>
    <div className="st-ctl">{children}</div>
  </div>
);
const Switch = ({ on, set, label }) => <button type="button" role="switch" aria-checked={!!on} aria-label={label} className={`st-switch${on ? ' on' : ''}`} onClick={() => set(!on)}><span /></button>;
const Seg = ({ value, options, set }) => <div className="st-seg" role="radiogroup">{options.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => set(k)}>{l}</button>)}</div>;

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
  const { spoilerMode, setSpoilerMode, language, setLanguage, accent, textSize, sky, setSetting, reduceMotion, autoAbout, showViews, playerMode, font, fontAll } = useSettings();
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

  const icon = `${import.meta.env.BASE_URL}icons/icon-192.png`;
  return (
    <PageContainer title="Install & settings">
      <div className="st">
        <section className="st-hero">
          <img src={icon} alt="" />
          <div><b>Unstable Archive</b><small>{stats.videos} {t('videos')} · {stats.arcs} {t('arcs')} · {favorites.length} {t('Favorites')}</small></div>
          <span className={`st-pill${online ? ' ok' : ''}`}>{online ? <Wifi size={14} aria-hidden="true" /> : <WifiOff size={14} aria-hidden="true" />}{online ? t('Online') : t('Offline')}</span>
        </section>

        {!installed && (
          <section className="st-install" id="install">
            <Smartphone size={30} aria-hidden="true" />
            <div><b>{t('Install the app')}</b><small>Open it like an app, full screen.</small></div>
            {canInstall && <Button variant="primary" icon={Download} onClick={install}><T>Install app</T></Button>}
            <details open={params.get('how') === '1' || !canInstall}><summary><T>How to install on my device</T></summary><Steps platform={platform} /></details>
          </section>
        )}
        {installed && <p className="st-ok"><CheckCircle2 size={16} aria-hidden="true" /> {t('Installed')}</p>}

        <Group title={t('New video notifications')}>
          {!notif.supported ? <p className="st-note">{t('This browser does not support notifications.')}</p> : (
            <>
              <Row icon={Bell} color="#ff6a4d" title={t('New video notifications')} sub={notif.permission === 'denied' ? t('Notifications are blocked in your browser settings for this site.') : notif.on ? t('Notifications are on.') : t('Notifications are off.')}>
                <Switch on={notif.on} set={(v) => (v ? notif.enable() : notif.disable())} label={t('New video notifications')} />
              </Row>
              {notif.on && notif.push && <div className="st-pad"><CreatorChoices /></div>}
              {notif.on && (
                <div className="st-pad st-tests">
                  <Button onClick={notif.test}>{t('Send a test notification')}</Button>
                  <Button onClick={() => { notif.testLater(); setTestLater(true); setTimeout(() => setTestLater(false), 8000); }}>{t('Send a test in 1 minute')}</Button>
                  {testLater && <p className="st-note" role="status">{t('A test notification will arrive in 1 minute. You can close the app now, but keep your browser open.')}</p>}
                </div>
              )}
            </>
          )}
        </Group>

        <Group title={t('Appearance')}>
          <Row icon={Languages} color="#3d8bff" title={t('Language')}><Seg value={language === 'ar' ? 'ar' : 'en'} options={[['en', 'English'], ['ar', 'العربية']]} set={setLanguage} /></Row>
          <Row icon={Palette} color="#c25cff" title={t('Accent color')} stack>
            <div className="st-swatches" role="radiogroup" aria-label={t('Accent color')}>
              {Object.entries(ACCENTS).map(([key, [c]]) => <button key={key} type="button" role="radio" aria-checked={accent === key} aria-label={key} className={`st-swatch${accent === key ? ' on' : ''}`} style={{ background: c }} onClick={() => setSetting('accent', key)} />)}
            </div>
          </Row>
          <Row icon={Sparkles} color="#2fbf8f" title={t('Sky theme')} stack>
            <div className="st-skies">
              {Object.entries(SKIES).map(([key, k]) => (
                <button key={key} type="button" role="radio" aria-checked={sky === key} className={sky === key ? 'on' : ''} onClick={() => setSetting('sky', key)}>
                  <span style={{ background: k.sky ? `linear-gradient(135deg, ${k.sky[0]}, rgb(${k.neb[0]}))` : 'var(--elevated)' }} />{t(k.name)}
                </button>
              ))}
            </div>
          </Row>
          <Row icon={Type} color="#ff9f45" title={t('Text size')} stack><Seg value={textSize} options={[['sm', t('Small')], ['md', t('Normal')], ['lg', t('Large')], ['xl', t('Extra large')]]} set={(v) => setSetting('textSize', v)} /></Row>
          <Row icon={Gamepad2} color="#4caf3a" title={t('App font')} sub={t('Pixel fonts like the video player. Pick Classic for the old look.')} stack>
            <div className="st-fonts" role="radiogroup" aria-label={t('App font')}>
              {Object.entries(FONTS).map(([key, f]) => (
                <button key={key} type="button" role="radio" aria-checked={(FONTS[font] ? font : 'pixelify') === key} className={(FONTS[font] ? font : 'pixelify') === key ? 'on' : ''} onClick={() => setSetting('font', key)}>
                  <span style={f.stack ? { fontFamily: `${f.stack}, monospace` } : undefined}>Unstable Archive</span><small>{key === 'classic' ? t('Classic') : f.name}</small>
                </button>
              ))}
            </div>
          </Row>
          <Row icon={Type} color="#7a8cff" title={t('Use the font for all text')} sub={t('Off: only titles and buttons use it. On: everything does.')}><Switch on={!!fontAll} set={(v) => setSetting('fontAll', v)} label={t('Use the font for all text')} /></Row>
          <Row icon={LayoutGrid} color="#5b6cff" title={t('Browsing')} sub={t('How video lists are shown by default.')}><Seg value={view === 'list' ? 'list' : 'grid'} options={[['grid', t('Grid view')], ['list', t('List view')]]} set={setView} /></Row>
        </Group>

        <Group title={t('Experience')}>
          <Row icon={Play} color="#e0443a" title={t('Video player')} sub={t('Site player: the archive\'s own controls. YouTube player: YouTube\'s controls.')} stack><Seg value={playerMode === 'youtube' ? 'youtube' : 'site'} options={[['site', t('Site player')], ['youtube', t('YouTube player')]]} set={(v) => setSetting('playerMode', v)} /></Row>
          <Row icon={EyeOff} color="#ef5b7b" title={t('Spoiler mode')} sub={t('Blurs video titles and thumbnails while you catch up.')}><Switch on={spoilerMode} set={setSpoilerMode} label={t('Spoiler mode')} /></Row>
          <Row icon={Wind} color="#26a6d1" title={t('Reduce motion')} sub={t('Turns off animations and zooming pictures.')}><Switch on={reduceMotion} set={(v) => setSetting('reduceMotion', v)} label={t('Reduce motion')} /></Row>
          <Row icon={Eye} color="#8e6bff" title={t('Show view counts')} sub={t('The number of views on video pictures.')}><Switch on={showViews !== false} set={(v) => setSetting('showViews', v)} label={t('Show view counts')} /></Row>
          <Row icon={Info} color="#d99a3c" title={t('Welcome card on start')} sub={t('Opens the Unstable SMP card each time you open the app.')}><Switch on={autoAbout !== false} set={(v) => setSetting('autoAbout', v)} label={t('Welcome card on start')} /></Row>
        </Group>

        <Group title={t('Your data')}>
          <Row icon={HardDrive} color="#6b7385" title={t('Your data')} sub={`${favorites.length} ${t('Favorites')} · ${watched} ${t('watched')}`} stack>
            <div className="st-tests"><Button icon={Download} onClick={exportBackup}><T>Export backup</T></Button><Button icon={Upload} onClick={() => fileRef.current?.click()}><T>Import backup</T></Button><Button icon={Trash2} onClick={clearAll}><T>Clear all</T></Button></div>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importBackup} />
            {msg && <p className="st-note" role="status">{msg}</p>}
          </Row>
          <Row icon={RefreshCw} color="#33b36b" title={t('Refresh app and clear cache')} sub={t('If something looks outdated or broken, refresh the app. Your favorites, progress and settings are kept.')} stack><Button onClick={refreshApp}>{t('Refresh app and clear cache')}</Button></Row>
          <Row icon={Flag} color="#e0654a" title={t('Report a correction')} stack><Button href={`https://github.com/${APP_CONFIG.repo.owner}/${APP_CONFIG.repo.name}/issues/new`}>{t('Report a correction')}</Button></Row>
        </Group>
        <p className="st-foot">Episode summaries and character descriptions come from the <a className="link" href="https://unstable-universe-mc.fandom.com" target="_blank" rel="noreferrer">Unstable Universe wiki</a>. Fan project, not official.</p>
      </div>
    </PageContainer>
  );
}
