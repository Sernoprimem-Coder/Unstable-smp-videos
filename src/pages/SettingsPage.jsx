import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Accessibility, Bell, BellRing, Brush, Check, CheckCircle2, Contrast, Copy, Database, Download, Eye, EyeOff, Film, Flag, Github, Heart, History, House, Info, Languages,
  LayoutGrid, Link as LinkIcon, Megaphone, Moon, Palette, Rocket, RefreshCw, RotateCcw, Rows3, Scaling, Search, Share2, SlidersHorizontal, Smartphone, Sparkles, StickyNote,
  Trash2, Type, Upload, Wind, X, Zap,
} from 'lucide-react';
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
const Tile = ({ icon: Icon, color, size = 18 }) => <i className="sx-ico" style={{ backgroundColor: color }}><Icon size={size} aria-hidden="true" /></i>;

const Card = ({ id, flash, title, hint, children }) => (
  <section className={`sx-section${flash === id ? ' flash' : ''}`} id={`sx-sec-${id}`}>
    {title && <h2 className="sx-h">{title}</h2>}
    <div className="sx-card">{children}</div>
    {hint && <p className="sx-hint">{hint}</p>}
  </section>
);

/* a row inside a card; `id` makes it findable from search */
const Row = ({ id, flash, icon, color, title, sub, children, below }) => (
  <div className={`sx-row${flash && flash === id ? ' flash-row' : ''}`} id={id ? `sx-sec-${id}` : undefined}>
    <div className="sx-row-top">
      {icon && <Tile icon={icon} color={color} />}
      <div className="sx-text"><b>{title}</b>{sub && <small>{sub}</small>}</div>
      {children && <div className="sx-ctl">{children}</div>}
    </div>
    {below && <div className="sx-below">{below}</div>}
  </div>
);

const Switch = ({ on, set, label, disabled }) => (
  <button type="button" role="switch" aria-checked={!!on} aria-label={label} disabled={disabled} className={`sx-switch${on ? ' on' : ''}`} onClick={() => set(!on)}><span /></button>
);

const Seg = ({ value, options, set, label }) => (
  <div className="sx-seg" role="radiogroup" aria-label={label} style={{ '--n': options.length, '--i': Math.max(0, options.findIndex(([k]) => k === value)) }}>
    <b className="sx-seg-thumb" aria-hidden="true" />
    {options.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={value === k} className={value === k ? 'on' : ''} onClick={() => set(k)}>{l}</button>)}
  </div>
);

/* picture tiles: [key, label, previewNode] */
const Tiles = ({ value, options, set, label, cols = 2 }) => (
  <div className="sx-tiles" role="radiogroup" aria-label={label} style={{ '--cols': cols }}>
    {options.map(([k, l, node]) => (
      <button key={k} type="button" role="radio" aria-checked={value === k} className={value === k ? 'on' : ''} onClick={() => set(k)}>
        <span className="sx-tile-pv">{node}</span><em>{l}</em>
        {value === k && <Check className="sx-tile-ck" size={14} strokeWidth={3.2} aria-hidden="true" />}
      </button>
    ))}
  </div>
);

const Slider = ({ value, min, max, step = 5, set, label, disabled }) => (
  <input type="range" className="sx-range" min={min} max={max} step={step} value={value} disabled={disabled} aria-label={label} onChange={(e) => set(Number(e.target.value))} style={{ '--p': `${((value - min) / (max - min)) * 100}%` }} />
);

const Action = ({ icon: Icon, color, children, sub, danger, ...rest }) => (
  <button type="button" className={`sx-action${danger ? ' danger' : ''}`} {...rest}>
    {Icon && <i className="sx-ico sm" style={color ? { backgroundColor: color } : undefined}><Icon size={16} aria-hidden="true" /></i>}
    <span className="sx-act-t">{children}{sub && <small>{sub}</small>}</span>
  </button>
);

const KEYS = () => Object.values(APP_CONFIG.storageKeys);
const readJson = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const fmtSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

function Steps({ platform }) {
  const { iOS, android, safariDesktop, firefox } = platform;
  if (iOS) return (<ol className="sx-steps"><li>Open this page in <strong>Safari</strong>.</li><li>Tap the <strong>Share</strong> button.</li><li>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li></ol>);
  if (android) return (<ol className="sx-steps"><li>Open this page in <strong>Chrome</strong>.</li><li>Tap the <strong>⋮</strong> menu.</li><li>Choose <strong><T>Install app</T></strong> (or <strong><T>Add to Home screen</T></strong>).</li></ol>);
  if (safariDesktop) return (<ol className="sx-steps"><li>In Safari choose <strong>File → Add to Dock</strong>.</li></ol>);
  if (firefox) return (<p className="sx-note">Firefox on desktop can't install web apps. Open this page in Chrome or Edge, or bookmark it.</p>);
  return (<ol className="sx-steps"><li>Open this page in <strong>Chrome</strong> or <strong>Edge</strong>.</li><li>Click the <strong>install icon</strong> at the right of the address bar, or open the browser menu.</li><li>Choose <strong><T>Install Unstable Archive</T></strong>.</li></ol>);
}

const TABS = ['general', 'look', 'access', 'alerts', 'app', 'data'];
const TEXT_EM = { sm: 0.9, md: 1, lg: 1.12, xl: 1.25 };
const I = (id, tab, icon, color, label, kw) => ({ id, tab, icon, color, label, kw });

export default function SettingsPage() {
  useDocumentTitle('Install & settings');
  const t = useT();
  const { canInstall, installed, install, platform } = usePwa();
  const S = useSettings();
  const { spoilerMode, setSpoilerMode, language, setLanguage, accent, sky, setSetting, reduceMotion, autoAbout, showViews, font } = S;
  const notif = useNewVideoNotifications();
  const { stats } = useArchive();
  const { favorites } = useFavorites();
  const { history } = useWatchHistory();
  const [params, setParams] = useSearchParams();
  const fileRef = useRef(null);
  const navRef = useRef(null);

  const [testLater, setTestLater] = useState(false);
  const [toast, setToast] = useState('');
  const [pending, setPending] = useState('');
  const [q, setQ] = useState('');
  const [flash, setFlash] = useState('');
  const [usage, setUsage] = useState(0);
  const [view, setViewState] = useState(() => readJson(APP_CONFIG.storageKeys.view, 'grid'));
  const setView = (v) => { setViewState(v); try { localStorage.setItem(APP_CONFIG.storageKeys.view, JSON.stringify(v)); } catch { /* ignore */ } };
  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 2600); };

  const tabParam = params.get('tab');
  const tab = TABS.includes(tabParam) ? tabParam : (params.get('how') === '1' ? 'app' : 'general');
  const setTab = (k) => { const p = new URLSearchParams(params); p.set('tab', k); p.delete('how'); setParams(p, { replace: true }); };

  const watched = history ? Object.values(history).filter((h) => h.watched).length : 0;
  const notesCount = Object.keys(readJson(APP_CONFIG.storageKeys.notes, {})).length;
  const dataBytes = KEYS().reduce((n, k) => n + (localStorage.getItem(k)?.length || 0), 0);
  const skyFx = S.skyFx !== false;
  const skyBright = S.skyBright ?? 100;

  useEffect(() => { navRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }, [tab]);
  useEffect(() => { navigator.storage?.estimate?.().then((e) => setUsage(e?.usage || 0)).catch(() => {}); }, [tab]);

  /* ---------- search index ---------- */
  const tabs = [
    { key: 'general', label: t('General'), icon: SlidersHorizontal, color: '#4f7cff' },
    { key: 'look', label: t('Appearance'), icon: Palette, color: '#b45cff' },
    { key: 'access', label: t('Accessibility'), icon: Accessibility, color: '#19b394' },
    { key: 'alerts', label: t('Alerts'), icon: BellRing, color: '#ff6a4d' },
    { key: 'app', label: t('Install & app'), icon: Smartphone, color: '#34b36b' },
    { key: 'data', label: t('Your data'), icon: Database, color: '#7a8399' },
  ];
  const INDEX = useMemo(() => [
    I('language', 'general', Languages, '#3d8bff', t('Language'), 'language english arabic عربي'),
    I('start', 'general', Rocket, '#ff7a3d', t('Open the app on'), 'start page home launch open favorites history videos'),
    I('browsing', 'general', LayoutGrid, '#5b6cff', t('Browsing'), 'browsing grid list view layout'),
    I('spoiler', 'general', EyeOff, '#ef5b7b', t('Spoiler mode'), 'spoiler blur hide titles thumbnails'),
    I('views', 'general', Eye, '#8e6bff', t('Show view counts'), 'views counts numbers'),
    I('welcome', 'general', Info, '#e0a030', t('Welcome card on start'), 'welcome card about start'),
    I('banner', 'general', Megaphone, '#ec5fa0', t('Show the new video banner'), 'banner new video strip top announcement'),
    I('promo', 'general', Download, '#2fb7c9', t('Show install suggestions'), 'install suggestion promo prompt home'),
    I('accent', 'look', Palette, '#b45cff', t('Accent color'), 'accent color theme gold violet blue green red pink'),
    I('sky', 'look', Moon, '#5b5fe0', t('Sky theme'), 'sky theme background end night forest ocean nether'),
    I('skyfx', 'look', Sparkles, '#d9a521', t('Stars and glow'), 'stars glow background starfield sky effects battery'),
    I('skybright', 'look', Zap, '#e6b800', t('Background brightness'), 'background brightness dim sky stars'),
    I('font', 'look', Type, '#4caf3a', t('App font'), 'font text pixel classic system'),
    I('corners', 'look', Brush, '#ff8a3d', t('Corners'), 'corners round sharp radius shape'),
    I('textsize', 'access', Scaling, '#19b394', t('Text size'), 'text size font bigger larger smaller zoom'),
    I('density', 'access', Rows3, '#3da0e0', t('Spacing'), 'spacing density compact roomy comfortable padding'),
    I('contrast', 'access', Contrast, '#5d6b82', t('High contrast'), 'contrast high readable bright text borders'),
    I('links', 'access', LinkIcon, '#4f7cff', t('Underline links'), 'underline links accessibility'),
    I('motion', 'access', Wind, '#26a6d1', t('Reduce motion'), 'motion animation reduce'),
    I('notif', 'alerts', BellRing, '#ff6a4d', t('New video notifications'), 'notifications alerts push reminder test creators'),
    I('install', 'app', Smartphone, '#34b36b', t('Install the app'), 'install app home screen pwa'),
    I('share', 'app', Share2, '#4f7cff', t('Share the app'), 'share link copy friends'),
    I('refresh', 'app', RefreshCw, '#2fa86b', t('Refresh app and clear cache'), 'refresh update cache fix broken outdated'),
    I('report', 'app', Flag, '#e0654a', t('Report a correction'), 'report correction issue bug github'),
    I('storage', 'data', Database, '#7a8399', t('Storage'), 'storage space size data used'),
    I('backup', 'data', Download, '#4f7cff', t('Export backup'), 'backup export import restore favorites progress'),
    I('danger', 'data', Trash2, '#e5736b', t('Danger zone'), 'clear delete reset erase history favorites notes settings'),
  ], [t]);
  const QUICK = ['notif', 'start', 'accent', 'textsize', 'backup'].map((id) => INDEX.find((x) => x.id === id));
  const results = useMemo(() => { const s = q.trim().toLowerCase(); return s ? INDEX.filter((x) => `${x.label} ${x.kw}`.toLowerCase().includes(s)) : []; }, [q, INDEX]);
  const jump = (item) => {
    setQ(''); setTab(item.tab); setFlash('');
    setTimeout(() => {
      setFlash(item.id);
      document.getElementById(`sx-sec-${item.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => setFlash(''), 1800);
    }, 140);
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
    KEYS().forEach((k) => { try { const v = localStorage.getItem(k); if (v !== null) data.data[k] = JSON.parse(v); } catch { /* skip */ } });
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `unstable-archive-backup-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    say(t('Backup downloaded.'));
  };
  const importBackup = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.app !== 'unstable-archive' || typeof parsed.data !== 'object') throw new Error('not a backup');
      const allowed = new Set(KEYS());
      Object.entries(parsed.data).forEach(([k, v]) => { if (allowed.has(k)) localStorage.setItem(k, JSON.stringify(v)); });
      say(t('Backup restored. Reloading…'));
      setTimeout(() => window.location.reload(), 700);
    } catch { say(t('That file is not a valid Unstable Archive backup.')); }
  };
  const copyLink = async () => { try { await navigator.clipboard.writeText(APP_CONFIG.liveUrl); say(t('Link copied.')); } catch { say(APP_CONFIG.liveUrl); } };
  const shareApp = async () => {
    try {
      if (navigator.share) await navigator.share({ title: APP_CONFIG.name, text: APP_CONFIG.tagline, url: APP_CONFIG.liveUrl });
      else await copyLink();
    } catch { /* cancelled */ }
  };
  const SK = APP_CONFIG.storageKeys;
  const DANGER = [
    { id: 'history', icon: History, color: '#e08a3d', label: t('Clear watch history'), sub: `${watched} ${t('watched')}`, keys: [SK.history], ask: t('Delete your watch history and progress?') },
    { id: 'favorites', icon: Heart, color: '#e5557a', label: t('Clear favorites'), sub: `${favorites.length} ${t('Favorites')}`, keys: [SK.favorites], ask: t('Remove all your favorites?') },
    { id: 'notes', icon: StickyNote, color: '#d9b430', label: t('Clear notes'), sub: `${notesCount}`, keys: [SK.notes], ask: t('Delete all your video notes?') },
    { id: 'reset', icon: RotateCcw, color: '#6b8cff', label: t('Reset settings to default'), sub: t('Keeps favorites and history'), keys: [SK.settings, SK.view, SK.bannerDismissed, SK.installDismissed], ask: t('Put every setting back to its default?') },
    { id: 'all', icon: Trash2, color: '#e5736b', label: t('Clear all'), sub: t('Favorites, history, notes and settings'), keys: KEYS(), ask: t('Delete all favorites, watch progress and settings on this device?') },
  ];
  const runDanger = (d) => { d.keys.forEach((k) => localStorage.removeItem(k)); window.location.reload(); };

  const icon = `${import.meta.env.BASE_URL}icons/icon-192.png`;
  const fontKey = FONTS[font] ? font : 'pixelify';
  const textSize = TEXT_EM[S.textSize] ? S.textSize : 'md';
  const corners = S.corners || 'normal';
  const density = S.density || 'normal';
  const startPage = S.startPage || 'home';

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
                  <Tile icon={r.icon} color={r.color} size={16} />
                  <span><b>{r.label}</b><small>{tabs.find((x) => x.key === r.tab)?.label}</small></span>
                </button>
              )) : <p>{t('No settings found')}</p>}
            </div>
          )}
        </div>

        <div className="sx-body">
          <nav className="sx-nav" role="tablist" aria-label={t('Install & settings')} ref={navRef}>
            {tabs.map(({ key, label, icon: Icon, color }) => (
              <button key={key} type="button" role="tab" id={`sx-tab-${key}`} aria-selected={tab === key} aria-controls={`sx-panel-${key}`} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>
                <i className="sx-ico" style={{ backgroundColor: color }}><Icon size={16} aria-hidden="true" /></i><span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="sx-main">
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

              {/* ================= GENERAL ================= */}
              {tab === 'general' && (
                <>
                  <Card id="language" flash={flash} title={t('Language')}>
                    <Row icon={Languages} color="#3d8bff" title={t('Language')} below={<Seg label={t('Language')} value={language === 'ar' ? 'ar' : 'en'} options={[['en', 'English'], ['ar', 'العربية']]} set={setLanguage} />} />
                  </Card>
                  <Card id="start" flash={flash} title={t('Open the app on')} hint={t('Where the app goes when you launch it. Only the first time you open it each session.')}>
                    <Row icon={Rocket} color="#ff7a3d" title={t('Open the app on')} below={
                      <Tiles label={t('Open the app on')} cols={4} value={startPage} set={(v) => setSetting('startPage', v)} options={[
                        ['home', t('Home'), <House size={22} aria-hidden="true" />],
                        ['videos', t('Videos'), <Film size={22} aria-hidden="true" />],
                        ['favorites', t('Favorites'), <Heart size={22} aria-hidden="true" />],
                        ['history', t('History'), <History size={22} aria-hidden="true" />],
                      ]} />
                    } />
                  </Card>
                  <Card title={t('Viewing')}>
                    <Row id="browsing" flash={flash} icon={LayoutGrid} color="#5b6cff" title={t('Browsing')} sub={t('How video lists are shown by default.')} below={<Seg label={t('Browsing')} value={view === 'list' ? 'list' : 'grid'} options={[['grid', t('Grid view')], ['list', t('List view')]]} set={setView} />} />
                    <Row id="spoiler" flash={flash} icon={EyeOff} color="#ef5b7b" title={t('Spoiler mode')} sub={t('Blurs video titles and thumbnails while you catch up.')}><Switch on={spoilerMode} set={setSpoilerMode} label={t('Spoiler mode')} /></Row>
                    <Row id="views" flash={flash} icon={Eye} color="#8e6bff" title={t('Show view counts')} sub={t('The number of views on video pictures.')}><Switch on={showViews !== false} set={(v) => setSetting('showViews', v)} label={t('Show view counts')} /></Row>
                  </Card>
                  <Card title={t('Banners and cards')}>
                    <Row id="welcome" flash={flash} icon={Info} color="#e0a030" title={t('Welcome card on start')} sub={t('Opens the Unstable SMP card each time you open the app.')}><Switch on={autoAbout !== false} set={(v) => setSetting('autoAbout', v)} label={t('Welcome card on start')} /></Row>
                    <Row id="banner" flash={flash} icon={Megaphone} color="#ec5fa0" title={t('Show the new video banner')} sub={t('The strip at the top when a new video is out.')}><Switch on={S.showBanner !== false} set={(v) => setSetting('showBanner', v)} label={t('Show the new video banner')} /></Row>
                    <Row id="promo" flash={flash} icon={Download} color="#2fb7c9" title={t('Show install suggestions')} sub={t('The small "install the app" card on the home page.')}><Switch on={S.showPromo !== false} set={(v) => setSetting('showPromo', v)} label={t('Show install suggestions')} /></Row>
                  </Card>
                </>
              )}

              {/* ================= APPEARANCE ================= */}
              {tab === 'look' && (
                <>
                  <Card id="accent" flash={flash} title={t('Accent color')}>
                    <Row icon={Palette} color="#b45cff" title={t('Accent color')} below={
                      <div className="sx-swatches" role="radiogroup" aria-label={t('Accent color')}>
                        {Object.entries(ACCENTS).map(([key, [c]]) => (
                          <button key={key} type="button" role="radio" aria-checked={accent === key} aria-label={key} className={accent === key ? 'on' : ''} style={{ background: c }} onClick={() => setSetting('accent', key)}>{accent === key && <Check size={18} strokeWidth={3} aria-hidden="true" />}</button>
                        ))}
                      </div>
                    } />
                  </Card>
                  <Card id="sky" flash={flash} title={t('Sky theme')}>
                    <Row icon={Moon} color="#5b5fe0" title={t('Sky theme')} below={
                      <div className="sx-skies" role="radiogroup" aria-label={t('Sky theme')}>
                        {Object.entries(SKIES).map(([key, k]) => (
                          <button key={key} type="button" role="radio" aria-checked={sky === key} className={sky === key ? 'on' : ''} onClick={() => setSetting('sky', key)}>
                            <span style={{ background: k.sky ? `linear-gradient(135deg, ${k.sky[0]}, rgb(${k.neb[0]}))` : 'var(--elevated)' }}>{sky === key && <Check size={16} strokeWidth={3} aria-hidden="true" />}</span>
                            <em>{t(k.name)}</em>
                          </button>
                        ))}
                      </div>
                    } />
                    <Row id="skyfx" flash={flash} icon={Sparkles} color="#d9a521" title={t('Stars and glow')} sub={t('Turn off the starry background to save battery.')}><Switch on={skyFx} set={(v) => setSetting('skyFx', v)} label={t('Stars and glow')} /></Row>
                    <Row id="skybright" flash={flash} icon={Zap} color="#e6b800" title={t('Background brightness')} sub={`${skyBright}%`} below={<Slider label={t('Background brightness')} min={20} max={100} step={5} value={skyBright} disabled={!skyFx} set={(v) => setSetting('skyBright', v)} />} />
                  </Card>
                  <Card id="font" flash={flash} title={t('App font')} hint={t('Pixelify Sans is the pixel look. Classic is the regular look.')}>
                    <Row icon={Type} color="#4caf3a" title={t('App font')} below={
                      <Tiles label={t('App font')} cols={3} value={fontKey} set={(v) => setSetting('font', v)} options={Object.entries(FONTS).map(([key, f]) => [
                        key, key === 'classic' ? t('Classic') : key === 'system' ? t('System') : f.name,
                        <span className="sx-aa" style={f.stack ? { fontFamily: `${f.stack}, monospace` } : undefined}>Aa</span>,
                      ])} />
                    } />
                  </Card>
                  <Card id="corners" flash={flash} title={t('Corners')} hint={t('Changes how round buttons, cards and menus look across the whole app.')}>
                    <Row icon={Brush} color="#ff8a3d" title={t('Corners')} below={
                      <Tiles label={t('Corners')} cols={3} value={corners} set={(v) => setSetting('corners', v)} options={[
                        ['sharp', t('Sharp'), <span className="sx-corner" style={{ borderTopLeftRadius: 2 }} />],
                        ['normal', t('Default'), <span className="sx-corner" style={{ borderTopLeftRadius: 10 }} />],
                        ['round', t('Round'), <span className="sx-corner" style={{ borderTopLeftRadius: 22 }} />],
                      ]} />
                    } />
                  </Card>
                </>
              )}

              {/* ================= ACCESSIBILITY ================= */}
              {tab === 'access' && (
                <>
                  <Card id="textsize" flash={flash} title={t('Text size')} hint={t('Makes all text in the app bigger or smaller.')}>
                    <Row icon={Scaling} color="#19b394" title={t('Text size')} below={
                      <Tiles label={t('Text size')} cols={4} value={textSize} set={(v) => setSetting('textSize', v)} options={[
                        ['sm', t('Small'), <span className="sx-aa" style={{ fontSize: '1.05rem' }}>Aa</span>],
                        ['md', t('Default'), <span className="sx-aa" style={{ fontSize: '1.4rem' }}>Aa</span>],
                        ['lg', t('Large'), <span className="sx-aa" style={{ fontSize: '1.75rem' }}>Aa</span>],
                        ['xl', t('Extra large'), <span className="sx-aa" style={{ fontSize: '2.1rem' }}>Aa</span>],
                      ]} />
                    } />
                  </Card>
                  <Card id="density" flash={flash} title={t('Spacing')}>
                    <Row icon={Rows3} color="#3da0e0" title={t('Spacing')} sub={t('How much room there is between things.')} below={<Seg label={t('Spacing')} value={density} options={[['compact', t('Compact')], ['normal', t('Default')], ['roomy', t('Roomy')]]} set={(v) => setSetting('density', v)} />} />
                  </Card>
                  <Card title={t('Vision and motion')}>
                    <Row id="contrast" flash={flash} icon={Contrast} color="#5d6b82" title={t('High contrast')} sub={t('Brighter text and stronger borders.')}><Switch on={!!S.highContrast} set={(v) => setSetting('highContrast', v)} label={t('High contrast')} /></Row>
                    <Row id="links" flash={flash} icon={LinkIcon} color="#4f7cff" title={t('Underline links')} sub={t('Makes links easier to spot.')}><Switch on={!!S.underlineLinks} set={(v) => setSetting('underlineLinks', v)} label={t('Underline links')} /></Row>
                    <Row id="motion" flash={flash} icon={Wind} color="#26a6d1" title={t('Reduce motion')} sub={t('Turns off animations and zooming pictures.')}><Switch on={!!reduceMotion} set={(v) => setSetting('reduceMotion', v)} label={t('Reduce motion')} /></Row>
                  </Card>
                </>
              )}

              {/* ================= ALERTS ================= */}
              {tab === 'alerts' && (
                <Card id="notif" flash={flash} title={t('New video notifications')}>
                  {!notif.supported ? <p className="sx-note">{t('This browser does not support notifications.')}</p> : (
                    <>
                      <Row icon={BellRing} color="#ff6a4d" title={t('New video notifications')} sub={notif.permission === 'denied' ? t('Notifications are blocked in your browser settings for this site.') : notif.on ? t('Notifications are on.') : t('Notifications are off.')}>
                        <Switch on={notif.on} set={(v) => (v ? notif.enable() : notif.disable())} label={t('New video notifications')} />
                      </Row>
                      {notif.on && notif.push && <div className="sx-block"><CreatorChoices /></div>}
                      {notif.on && (
                        <div className="sx-block sx-actions">
                          <Action icon={Bell} color="#ff6a4d" onClick={notif.test}>{t('Send a test notification')}</Action>
                          <Action icon={Bell} color="#e0a030" onClick={() => { notif.testLater(); setTestLater(true); setTimeout(() => setTestLater(false), 8000); }}>{t('Send a test in 1 minute')}</Action>
                          {testLater && <p className="sx-note" role="status">{t('A test notification will arrive in 1 minute. You can close the app now, but keep your browser open.')}</p>}
                        </div>
                      )}
                    </>
                  )}
                </Card>
              )}

              {/* ================= INSTALL & APP ================= */}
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
                  <Card id="share" flash={flash} title={t('Share the app')}>
                    <div className="sx-list">
                      <Action icon={Share2} color="#4f7cff" onClick={shareApp} sub={APP_CONFIG.liveUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}>{t('Share the app')}</Action>
                      <Action icon={Copy} color="#7a8399" onClick={copyLink}>{t('Copy link')}</Action>
                    </div>
                  </Card>
                  <Card id="refresh" flash={flash} title={t('Refresh app and clear cache')} hint={t('If something looks outdated or broken, refresh the app. Your favorites, progress and settings are kept.')}>
                    <div className="sx-list"><Action icon={RefreshCw} color="#2fa86b" onClick={refreshApp}>{t('Refresh app and clear cache')}</Action></div>
                  </Card>
                  <Card id="report" flash={flash} title={t('Help and about')}>
                    <div className="sx-list">
                      <a className="sx-action" href={`https://github.com/${APP_CONFIG.repo.owner}/${APP_CONFIG.repo.name}/issues/new`} target="_blank" rel="noreferrer noopener"><i className="sx-ico sm" style={{ backgroundColor: '#e0654a' }}><Flag size={16} aria-hidden="true" /></i><span className="sx-act-t">{t('Report a correction')}</span></a>
                      <a className="sx-action" href={`https://github.com/${APP_CONFIG.repo.owner}/${APP_CONFIG.repo.name}`} target="_blank" rel="noreferrer noopener"><i className="sx-ico sm" style={{ backgroundColor: '#3b3f4a' }}><Github size={16} aria-hidden="true" /></i><span className="sx-act-t">{t('View the project on GitHub')}<small>{APP_CONFIG.repo.owner}/{APP_CONFIG.repo.name}</small></span></a>
                    </div>
                  </Card>
                </>
              )}

              {/* ================= YOUR DATA ================= */}
              {tab === 'data' && (
                <>
                  <Card id="storage" flash={flash} title={t('Storage')} hint={t('Everything is saved on this device only. Nothing is sent to a server.')}>
                    <div className="sx-statgrid">
                      <div><Heart size={18} aria-hidden="true" /><strong>{favorites.length}</strong><span>{t('Favorites')}</span></div>
                      <div><History size={18} aria-hidden="true" /><strong>{watched}</strong><span>{t('watched')}</span></div>
                      <div><StickyNote size={18} aria-hidden="true" /><strong>{notesCount}</strong><span>{t('Notes')}</span></div>
                      <div><Database size={18} aria-hidden="true" /><strong>{fmtSize(dataBytes)}</strong><span>{t('Saved data')}</span></div>
                    </div>
                    {usage > 0 && <p className="sx-note">{t('App storage including offline files')}: <strong>{fmtSize(usage)}</strong></p>}
                  </Card>
                  <Card id="backup" flash={flash} title={t('Backup')} hint={t('Save your favorites, progress, notes and settings to a file, and restore them on any device.')}>
                    <div className="sx-list">
                      <Action icon={Download} color="#4f7cff" onClick={exportBackup}><T>Export backup</T></Action>
                      <Action icon={Upload} color="#19b394" onClick={() => fileRef.current?.click()}><T>Import backup</T></Action>
                    </div>
                    <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importBackup} />
                  </Card>
                  <Card id="danger" flash={flash} title={t('Danger zone')}>
                    <div className="sx-list">
                      {DANGER.map((d) => (pending === d.id ? (
                        <div className="sx-confirm" role="alertdialog" aria-label={d.label} key={d.id}>
                          <p>{d.ask}</p>
                          <div><button type="button" className="sx-btn-cancel" onClick={() => setPending('')}>{t('Cancel')}</button><button type="button" className="sx-btn-del" onClick={() => runDanger(d)}>{d.id === 'reset' ? t('Reset') : t('Delete')}</button></div>
                        </div>
                      ) : (
                        <Action key={d.id} icon={d.icon} color={d.color} danger={d.id === 'all'} sub={d.sub} onClick={() => setPending(d.id)}>{d.label}</Action>
                      )))}
                    </div>
                  </Card>
                </>
              )}
            </div>

            <p className="sx-foot">Episode summaries and character descriptions come from the <a className="link" href="https://unstable-universe-mc.fandom.com" target="_blank" rel="noreferrer">Unstable Universe wiki</a>. Fan project, not official.</p>
          </div>
        </div>
        {toast && <div className="sx-toast" role="status">{toast}</div>}
      </div>
    </PageContainer>
  );
}
