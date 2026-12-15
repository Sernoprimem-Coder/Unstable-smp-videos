import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell, Check, CheckCircle2, Download, Eye, EyeOff, Flag, HardDrive, Info, Languages, LayoutGrid, Palette, RefreshCw, Search, Smartphone, Sparkles, SlidersHorizontal, Trash2, Type, Upload, Wind, X } from 'lucide-react';
import '../styles/settings.css';
import PageContainer from '../components/layout/PageContainer';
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

/* ---------- building blocks ---------- */
const Card = ({ id, flash, title, hint, children }) => (
  <section className={`sx-section${flash === id ? ' flash' : ''}`} id={`sx-sec-${id}`}>
    {title && <h2 className="sx-h">{title}</h2>}
    <div className="sx-card">{children}</div>
    {hint && <p className="sx-hint">{hint}</p>}
  </section>
);

const Row = ({ icon: Icon, color, title, sub, children, below }) => (
  <div className="sx-row">
    <div className="sx-row-top">
      {Icon && <i className="sx-ico" style={{ background: color }}><Icon size={18} aria-hidden="true" /></i>}
      <div className="sx-text"><b>{title}</b>{sub && <small>{sub}</small>}</div>
      {children && <div className="sx-ctl">{children}</div>}
    </div>
    {below && <div className="sx-below">{below}</div>}
  </div>
);

const Switch = ({ on, set, label }) => (
  <button type="button" role="switch" aria-checked={!!on} aria-label={label} className={`sx-switch${on ? ' on' : ''}`} onClick={() => set(!on)}><span /></button>
);

const Seg = ({ value, options, set, label }) => (
  <div className="sx-seg" role="radiogroup" aria-label={label} style={{ '--n': options.length, '--i': Math.max(0, options.findIndex(([k]) => k === value)) }}>
    <b className="sx-seg-thumb" aria-hidden="true" />
    {options.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={value === k} className={value === k ? 'on' : ''} onClick={() => set(k)}>{l}</button>)}
  </div>
);

const Action = ({ icon: Icon, children, danger, ...rest }) => (
  <button type="button" className={`sx-action${danger ? ' danger' : ''}`} {...rest}>{Icon && <Icon size={18} aria-hidden="true" />}<span>{children}</span></button>
);

const BACKUP_KEYS = () => Object.values(APP_CONFIG.storageKeys);

function Steps({ platform }) {
  const { iOS, android, safariDesktop, firefox } = platform;
  if (iOS) return (<ol className="sx-steps"><li>Open this page in <strong>Safari</strong>.</li><li>Tap the <strong>Share</strong> button.</li><li>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li></ol>);
  if (android) return (<ol className="sx-steps"><li>Open this page in <strong>Chrome</strong>.</li><li>Tap the <strong>⋮</strong> menu.</li><li>Choose <strong><T>Install app</T></strong> (or <strong><T>Add to Home screen</T></strong>).</li></ol>);
  if (safariDesktop) return (<ol className="sx-steps"><li>In Safari choose <strong>File → Add to Dock</strong>.</li></ol>);
  if (firefox) return (<p className="sx-note">Firefox on desktop can't install web apps. Open this page in Chrome or Edge, or bookmark it.</p>);
  return (<ol className="sx-steps"><li>Open this page in <strong>Chrome</strong> or <strong>Edge</strong>.</li><li>Click the <strong>install icon</strong> at the right of the address bar, or open the browser menu.</li><li>Choose <strong><T>Install Unstable Archive</T></strong>.</li></ol>);
}

const TABS = ['alerts', 'look', 'viewing', 'app', 'data'];

export default function SettingsPage() {
  useDocumentTitle('Install & settings');
  const t = useT();
  const { canInstall, installed, install, platform } = usePwa();
  const { spoilerMode, setSpoilerMode, language, setLanguage, accent, sky, setSetting, reduceMotion, autoAbout, showViews, font } = useSettings();
  const notif = useNewVideoNotifications();
  const { stats } = useArchive();
  const { favorites } = useFavorites();
  const { history } = useWatchHistory();
  const [params, setParams] = useSearchParams();
  const fileRef = useRef(null);
  const navRef = useRef(null);

  const [testLater, setTestLater] = useState(false);
  const [msg, setMsg] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [q, setQ] = useState('');
  const [flash, setFlash] = useState('');
  const [view, setViewState] = useState(() => { try { return JSON.parse(localStorage.getItem(APP_CONFIG.storageKeys.view)) || 'grid'; } catch { return 'grid'; } });
  const setView = (v) => { setViewState(v); try { localStorage.setItem(APP_CONFIG.storageKeys.view, JSON.stringify(v)); } catch { /* ignore */ } };

  const tabParam = params.get('tab');
  const tab = TABS.includes(tabParam) ? tabParam : (params.get('how') === '1' ? 'app' : 'alerts');
  const setTab = (k) => { const p = new URLSearchParams(params); p.set('tab', k); p.delete('how'); setParams(p, { replace: true }); };

  const watched = history ? Object.values(history).filter((h) => h.watched).length : 0;

  /* keep the active tab visible in the scrolling phone bar */
  useEffect(() => {
    navRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [tab]);

  /* ---------- search ---------- */
  const tabs = [
    { key: 'alerts', label: t('Alerts'), icon: Bell, color: '#ff6a4d' },
    { key: 'look', label: t('Appearance'), icon: Palette, color: '#c25cff' },
    { key: 'viewing', label: t('Experience'), icon: SlidersHorizontal, color: '#3d8bff' },
    { key: 'app', label: t('Install & app'), icon: Smartphone, color: '#2fbf8f' },
    { key: 'data', label: t('Your data'), icon: HardDrive, color: '#6b7385' },
  ];
  const INDEX = useMemo(() => [
    { id: 'notif', tab: 'alerts', icon: Bell, color: '#ff6a4d', label: t('New video notifications'), kw: 'notifications alerts push reminder test creators' },
    { id: 'language', tab: 'look', icon: Languages, color: '#3d8bff', label: t('Language'), kw: 'language english arabic عربي' },
    { id: 'accent', tab: 'look', icon: Palette, color: '#c25cff', label: t('Accent color'), kw: 'accent color theme gold violet blue green red pink' },
    { id: 'sky', tab: 'look', icon: Sparkles, color: '#2fbf8f', label: t('Sky theme'), kw: 'sky theme background end night forest ocean nether' },
    { id: 'font', tab: 'look', icon: Type, color: '#4caf3a', label: t('App font'), kw: 'font text pixel classic' },
    { id: 'browsing', tab: 'viewing', icon: LayoutGrid, color: '#5b6cff', label: t('Browsing'), kw: 'browsing grid list view layout' },
    { id: 'spoiler', tab: 'viewing', icon: EyeOff, color: '#ef5b7b', label: t('Spoiler mode'), kw: 'spoiler blur hide titles thumbnails' },
    { id: 'views', tab: 'viewing', icon: Eye, color: '#8e6bff', label: t('Show view counts'), kw: 'views counts numbers' },
    { id: 'motion', tab: 'viewing', icon: Wind, color: '#26a6d1', label: t('Reduce motion'), kw: 'motion animation reduce' },
    { id: 'welcome', tab: 'viewing', icon: Info, color: '#d99a3c', label: t('Welcome card on start'), kw: 'welcome card about start' },
    { id: 'install', tab: 'app', icon: Smartphone, color: '#2fbf8f', label: t('Install the app'), kw: 'install app home screen pwa' },
    { id: 'refresh', tab: 'app', icon: RefreshCw, color: '#33b36b', label: t('Refresh app and clear cache'), kw: 'refresh update cache fix broken outdated' },
    { id: 'report', tab: 'app', icon: Flag, color: '#e0654a', label: t('Report a correction'), kw: 'report correction issue bug github' },
    { id: 'backup', tab: 'data', icon: Download, color: '#6b7385', label: t('Export backup'), kw: 'backup export import restore favorites progress' },
    { id: 'danger', tab: 'data', icon: Trash2, color: '#e5736b', label: t('Clear all'), kw: 'clear delete reset erase data' },
  ], [t]);
  const QUICK = ['notif', 'language', 'accent', 'spoiler', 'backup'].map((id) => INDEX.find((x) => x.id === id));
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return INDEX.filter((x) => `${x.label} ${x.kw}`.toLowerCase().includes(s));
  }, [q, INDEX]);

  const jump = (item) => {
    setQ(''); setTab(item.tab); setFlash('');
    setTimeout(() => {
      setFlash(item.id);
      document.getElementById(`sx-sec-${item.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => setFlash(''), 1800);
    }, 120);
  };

  /* ---------- actions ---------- */
  const refreshApp = async () => {
    try {
      const regs = await navigator.serviceWorker?.getRegistrations?.();
      await Promise.all((regs || []).map((r) => r.unregister()));
      const keys = await caches?.keys?.();
      await Promise.all((keys || []).map((k) => caches.delete(k)));
    } catch { /* ignore */ }
    window.location.reload();
  };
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
    BACKUP_KEYS().forEach((k) => localStorage.removeItem(k));
    window.location.reload();
  };

  const icon = `${import.meta.env.BASE_URL}icons/icon-192.png`;
  const fontKey = FONTS[font] ? font : 'pixelify';

  return (
    <PageContainer title="Install & settings">
      <div className="sx">
        {/* search */}
        <div className="sx-searchwrap">
          <label className="sx-search">
            <Search size={19} aria-hidden="true" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search settings')} aria-label={t('Search settings')} enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck="false" />
            {q && <button type="button" className="sx-clear" aria-label={t('Clear')} onClick={() => setQ('')}><X size={16} aria-hidden="true" /></button>}
          </label>
          {q.trim() && (
            <div className="sx-results" role="listbox">
              {results.length ? results.map((r) => (
                <button key={r.id} type="button" role="option" onClick={() => jump(r)}>
                  <i style={{ background: r.color }}><r.icon size={16} aria-hidden="true" /></i>
                  <span><b>{r.label}</b><small>{tabs.find((x) => x.key === r.tab)?.label}</small></span>
                </button>
              )) : <p>{t('No settings found')}</p>}
            </div>
          )}
        </div>

        <div className="sx-body">
          {/* sidebar / phone tab bar */}
          <nav className="sx-nav" role="tablist" aria-label={t('Install & settings')} ref={navRef}>
            {tabs.map(({ key, label, icon: Icon, color }) => (
              <button key={key} type="button" role="tab" id={`sx-tab-${key}`} aria-selected={tab === key} aria-controls={`sx-panel-${key}`} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>
                <i style={{ background: color }}><Icon size={16} aria-hidden="true" /></i><span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="sx-main">
            {/* profile-style summary + most searched */}
            <section className="sx-hero">
              <img src={icon} alt="" />
              <div className="sx-hero-text">
                <b>Unstable Archive</b>
                <div className="sx-stats">
                  <span><strong>{stats.videos}</strong> {t('videos')}</span>
                  <span><strong>{stats.arcs}</strong> {t('arcs')}</span>
                  <span><strong>{favorites.length}</strong> {t('Favorites')}</span>
                  <span><strong>{watched}</strong> {t('watched')}</span>
                </div>
              </div>
              {installed && <span className="sx-pill ok"><CheckCircle2 size={14} aria-hidden="true" />{t('Installed')}</span>}
            </section>

            <div className="sx-quick">
              <h2 className="sx-h">{t('Most searched')}</h2>
              <div className="sx-chips">
                {QUICK.map((it) => <button key={it.id} type="button" onClick={() => jump(it)}><it.icon size={16} aria-hidden="true" />{it.label}</button>)}
              </div>
            </div>

            <div className="sx-panel" role="tabpanel" id={`sx-panel-${tab}`} aria-labelledby={`sx-tab-${tab}`} key={tab}>
              {tab === 'alerts' && (
                <Card id="notif" flash={flash} title={t('New video notifications')}>
                  {!notif.supported ? <p className="sx-note">{t('This browser does not support notifications.')}</p> : (
                    <>
                      <Row icon={Bell} color="#ff6a4d" title={t('New video notifications')} sub={notif.permission === 'denied' ? t('Notifications are blocked in your browser settings for this site.') : notif.on ? t('Notifications are on.') : t('Notifications are off.')}>
                        <Switch on={notif.on} set={(v) => (v ? notif.enable() : notif.disable())} label={t('New video notifications')} />
                      </Row>
                      {notif.on && notif.push && <div className="sx-block"><CreatorChoices /></div>}
                      {notif.on && (
                        <div className="sx-block sx-actions">
                          <Action onClick={notif.test}>{t('Send a test notification')}</Action>
                          <Action onClick={() => { notif.testLater(); setTestLater(true); setTimeout(() => setTestLater(false), 8000); }}>{t('Send a test in 1 minute')}</Action>
                          {testLater && <p className="sx-note" role="status">{t('A test notification will arrive in 1 minute. You can close the app now, but keep your browser open.')}</p>}
                        </div>
                      )}
                    </>
                  )}
                </Card>
              )}

              {tab === 'look' && (
                <>
                  <Card id="language" flash={flash} title={t('Language')}>
                    <Row icon={Languages} color="#3d8bff" title={t('Language')} below={<Seg label={t('Language')} value={language === 'ar' ? 'ar' : 'en'} options={[['en', 'English'], ['ar', 'العربية']]} set={setLanguage} />} />
                  </Card>
                  <Card id="accent" flash={flash} title={t('Accent color')}>
                    <Row icon={Palette} color="#c25cff" title={t('Accent color')} below={
                      <div className="sx-swatches" role="radiogroup" aria-label={t('Accent color')}>
                        {Object.entries(ACCENTS).map(([key, [c]]) => (
                          <button key={key} type="button" role="radio" aria-checked={accent === key} aria-label={key} className={accent === key ? 'on' : ''} style={{ background: c }} onClick={() => setSetting('accent', key)}>{accent === key && <Check size={18} strokeWidth={3} aria-hidden="true" />}</button>
                        ))}
                      </div>
                    } />
                  </Card>
                  <Card id="sky" flash={flash} title={t('Sky theme')}>
                    <Row icon={Sparkles} color="#2fbf8f" title={t('Sky theme')} below={
                      <div className="sx-skies" role="radiogroup" aria-label={t('Sky theme')}>
                        {Object.entries(SKIES).map(([key, k]) => (
                          <button key={key} type="button" role="radio" aria-checked={sky === key} className={sky === key ? 'on' : ''} onClick={() => setSetting('sky', key)}>
                            <span style={{ background: k.sky ? `linear-gradient(135deg, ${k.sky[0]}, rgb(${k.neb[0]}))` : 'var(--elevated)' }}>{sky === key && <Check size={16} strokeWidth={3} aria-hidden="true" />}</span>
                            <em>{t(k.name)}</em>
                          </button>
                        ))}
                      </div>
                    } />
                  </Card>
                  <Card id="font" flash={flash} title={t('App font')} hint={t('Pixelify Sans is the pixel look. Classic is the regular look.')}>
                    <Row icon={Type} color="#4caf3a" title={t('App font')} below={
                      <div className="sx-fonts" role="radiogroup" aria-label={t('App font')}>
                        {Object.entries(FONTS).map(([key, f]) => (
                          <button key={key} type="button" role="radio" aria-checked={fontKey === key} className={fontKey === key ? 'on' : ''} onClick={() => setSetting('font', key)}>
                            <span style={f.stack ? { fontFamily: `${f.stack}, monospace` } : undefined}>Aa</span>
                            <em>{key === 'classic' ? t('Classic') : f.name}</em>
                          </button>
                        ))}
                      </div>
                    } />
                  </Card>
                </>
              )}

              {tab === 'viewing' && (
                <>
                  <Card id="browsing" flash={flash} title={t('Browsing')}>
                    <Row icon={LayoutGrid} color="#5b6cff" title={t('Browsing')} sub={t('How video lists are shown by default.')} below={<Seg label={t('Browsing')} value={view === 'list' ? 'list' : 'grid'} options={[['grid', t('Grid view')], ['list', t('List view')]]} set={setView} />} />
                  </Card>
                  <Card id="experience" flash={flash} title={t('Experience')}>
                    <div id="sx-sec-spoiler" className={flash === 'spoiler' ? 'flash-row' : ''}><Row icon={EyeOff} color="#ef5b7b" title={t('Spoiler mode')} sub={t('Blurs video titles and thumbnails while you catch up.')}><Switch on={spoilerMode} set={setSpoilerMode} label={t('Spoiler mode')} /></Row></div>
                    <div id="sx-sec-views" className={flash === 'views' ? 'flash-row' : ''}><Row icon={Eye} color="#8e6bff" title={t('Show view counts')} sub={t('The number of views on video pictures.')}><Switch on={showViews !== false} set={(v) => setSetting('showViews', v)} label={t('Show view counts')} /></Row></div>
                    <div id="sx-sec-motion" className={flash === 'motion' ? 'flash-row' : ''}><Row icon={Wind} color="#26a6d1" title={t('Reduce motion')} sub={t('Turns off animations and zooming pictures.')}><Switch on={reduceMotion} set={(v) => setSetting('reduceMotion', v)} label={t('Reduce motion')} /></Row></div>
                    <div id="sx-sec-welcome" className={flash === 'welcome' ? 'flash-row' : ''}><Row icon={Info} color="#d99a3c" title={t('Welcome card on start')} sub={t('Opens the Unstable SMP card each time you open the app.')}><Switch on={autoAbout !== false} set={(v) => setSetting('autoAbout', v)} label={t('Welcome card on start')} /></Row></div>
                  </Card>
                </>
              )}

              {tab === 'app' && (
                <>
                  <Card id="install" flash={flash} title={t('Install the app')}>
                    {installed ? (
                      <Row icon={CheckCircle2} color="#34c759" title={t('Installed')} sub={t('Open it like an app, full screen.')} />
                    ) : (
                      <div className="sx-install">
                        <div className="sx-install-top">
                          <i><Smartphone size={26} aria-hidden="true" /></i>
                          <div><b>{t('Install the app')}</b><small>{t('Open it like an app, full screen.')}</small></div>
                        </div>
                        {canInstall && <button type="button" className="sx-install-btn" onClick={install}><Download size={18} aria-hidden="true" /><T>Install app</T></button>}
                        <h3><T>How to install on my device</T></h3>
                        <Steps platform={platform} />
                      </div>
                    )}
                  </Card>
                  <Card id="refresh" flash={flash} title={t('Refresh app and clear cache')} hint={t('If something looks outdated or broken, refresh the app. Your favorites, progress and settings are kept.')}>
                    <div className="sx-list"><Action icon={RefreshCw} onClick={refreshApp}>{t('Refresh app and clear cache')}</Action></div>
                  </Card>
                  <Card id="report" flash={flash} title={t('Report a correction')}>
                    <div className="sx-list"><a className="sx-action" href={`https://github.com/${APP_CONFIG.repo.owner}/${APP_CONFIG.repo.name}/issues/new`} target="_blank" rel="noreferrer noopener"><Flag size={18} aria-hidden="true" /><span>{t('Report a correction')}</span></a></div>
                  </Card>
                </>
              )}

              {tab === 'data' && (
                <>
                  <Card id="backup" flash={flash} title={t('Your data')} hint={`${favorites.length} ${t('Favorites')} · ${watched} ${t('watched')}`}>
                    <div className="sx-list">
                      <Action icon={Download} onClick={exportBackup}><T>Export backup</T></Action>
                      <Action icon={Upload} onClick={() => fileRef.current?.click()}><T>Import backup</T></Action>
                    </div>
                    <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importBackup} />
                    {msg && <p className="sx-note" role="status">{t(msg)}</p>}
                  </Card>
                  <Card id="danger" flash={flash} title={t('Danger zone')}>
                    <div className="sx-list">
                      {!confirmClear ? (
                        <Action icon={Trash2} danger onClick={() => setConfirmClear(true)}><T>Clear all</T></Action>
                      ) : (
                        <div className="sx-confirm" role="alertdialog" aria-label={t('Clear all')}>
                          <p>{t('Delete all favorites, watch progress and settings on this device?')}</p>
                          <div><button type="button" className="sx-btn-cancel" onClick={() => setConfirmClear(false)}>{t('Cancel')}</button><button type="button" className="sx-btn-del" onClick={clearAll}>{t('Delete everything')}</button></div>
                        </div>
                      )}
                    </div>
                  </Card>
                </>
              )}
            </div>

            <p className="sx-foot">Episode summaries and character descriptions come from the <a className="link" href="https://unstable-universe-mc.fandom.com" target="_blank" rel="noreferrer">Unstable Universe wiki</a>. Fan project, not official.</p>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
