import { createContext, useCallback, useEffect, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { APP_CONFIG } from '../app/AppConfig';
import '../styles/fonts.css';
import '../styles/prefs.css';

export const SettingsContext = createContext(null);

// [gold, bright, "r, g, b" for borders]
export const ACCENTS = {
  gold: ['#D6AE63', '#F0CD83', '214, 174, 99'],
  violet: ['#9B7BEA', '#C4B2FA', '155, 123, 234'],
  blue: ['#5AA2F0', '#9CC9FA', '90, 162, 240'],
  green: ['#4FBF7F', '#8FE0AE', '79, 191, 127'],
  red: ['#E86A6A', '#F6A3A3', '232, 106, 106'],
  pink: ['#E27AB5', '#F4AED6', '226, 122, 181'],
};
// Sky themes (colors from unstable-atlas/timeline). `default` keeps the app's own look.
// [label, bg, skyTop, skyMid, skyBottom, "r, g, b" nebula tints..., star colors...]
export const SKIES = {
  end: { name: 'The End', bg: '#060409', sky: ['#050308', '#0a0710', '#100b17'], neb: ['130,60,200', '200,185,90', '100,40,170'], stars: ['#fffbd8', '#e2d4ff', '#ffffff'] },
  night: { name: 'Night sky', bg: '#070816', sky: ['#05061a', '#0b0a26', '#120a2a'], neb: ['120,60,220', '40,120,220', '200,50,160'], stars: ['#ffffff', '#cfd8ff', '#ffe9c4', '#d9c4ff'] },
  forest: { name: 'Forest', bg: '#050d09', sky: ['#030c08', '#06170f', '#0b2015'], neb: ['40,160,90', '30,150,140', '100,170,50'], stars: ['#fffbe8', '#ffe6a8', '#dcffc4'] },
  ocean: { name: 'Ocean', bg: '#040c18', sky: ['#020a18', '#04172a', '#072335'], neb: ['30,140,210', '20,170,180', '40,90,220'], stars: ['#ffffff', '#d4f4ff', '#b8e6ff'] },
  nether: { name: 'Nether', bg: '#110406', sky: ['#130406', '#200709', '#2b0b09'], neb: ['210,50,30', '235,110,30', '170,30,50'], stars: ['#ffd8a8', '#ffb070', '#ff8a50'] },
};
SKIES.classic = { name: 'Classic' };
// The End is the default; the old `default` value (Classic) saved by earlier versions also maps to it.
export const normSky = (s) => (!s || s === 'default' ? 'end' : s);
const mix = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * amt));
  return `rgb(${c.join(',')})`;
};
// App fonts (loaded from Google Fonts in index.html). `classic` keeps the old look.
export const FONTS = {
  pixelify: { name: 'Pixelify Sans', stack: '"Pixelify Sans"' },
  classic: { name: 'Classic', stack: null },
  system: { name: 'System', stack: '-apple-system, BlinkMacSystemFont, \"Segoe UI\", system-ui, sans-serif' },
};
export const TEXT_SIZES = { sm: '90%', md: '100%', lg: '112%', xl: '125%' };

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useLocalStorage(APP_CONFIG.storageKeys.settings, { spoilerMode: false, language: 'en', accent: 'gold', textSize: 'md', sky: 'end' });
  const setSpoilerMode = useCallback((on) => setSettings((s) => ({ ...s, spoilerMode: !!on })), [setSettings]);
  const setLanguage = useCallback((language) => setSettings((x) => ({ ...x, language })), [setSettings]);
  const setSetting = useCallback((key, val) => setSettings((x) => ({ ...x, [key]: val })), [setSettings]);
  useEffect(() => {
    const a = ACCENTS[settings.accent] || ACCENTS.gold;
    const r = document.documentElement.style;
    r.setProperty('--gold', a[0]); r.setProperty('--gold-bright', a[1]);
    const hc = !!settings.highContrast;
    r.setProperty('--border', `rgba(${a[2]}, ${hc ? 0.32 : 0.14})`); r.setProperty('--border-strong', `rgba(${a[2]}, ${hc ? 0.8 : 0.34})`);
  }, [settings.accent, settings.highContrast]);
  useEffect(() => {
    const root = document.documentElement;
    const s = SKIES[normSky(settings.sky)];
    const vars = ['--bg', '--bg-2', '--card', '--elevated', '--sky-top', '--sky-mid', '--sky-bottom'];
    if (!s || !s.bg) { vars.forEach((v) => root.style.removeProperty(v)); root.removeAttribute('data-sky'); return; }
    root.style.setProperty('--bg', s.bg); root.style.setProperty('--bg-2', mix(s.bg, 0.03));
    root.style.setProperty('--card', mix(s.bg, 0.06)); root.style.setProperty('--elevated', mix(s.bg, 0.1));
    root.style.setProperty('--sky-top', s.sky[0]); root.style.setProperty('--sky-mid', s.sky[1]); root.style.setProperty('--sky-bottom', s.sky[2]);
    root.setAttribute('data-sky', normSky(settings.sky));
  }, [settings.sky]);
  useEffect(() => {
    const key = FONTS[settings.font] ? settings.font : 'pixelify';
    const f = FONTS[key]; const r = document.documentElement;
    r.setAttribute('data-font', key);
    if (f.stack) {
      r.style.setProperty('--font-display', `${f.stack}, "Courier New", ui-monospace, monospace`);
      r.style.setProperty('--font-body', `${f.stack}, "Segoe UI", system-ui, sans-serif`);
    } else { r.style.removeProperty('--font-display'); r.style.removeProperty('--font-body'); }
  }, [settings.font]);
  useEffect(() => { document.documentElement.style.fontSize = '100%'; }, []);
  useEffect(() => {
    const r = document.documentElement;
    r.setAttribute('data-corners', settings.corners || 'normal');
    r.setAttribute('data-density', settings.density || 'normal');
    r.classList.toggle('hc', !!settings.highContrast);
    r.classList.toggle('ul-links', !!settings.underlineLinks);
    r.classList.toggle('no-sky', settings.skyFx === false);
    r.classList.toggle('no-banner', settings.showBanner === false);
    r.classList.toggle('no-promo', settings.showPromo === false);
    r.style.setProperty('--sky-bright', String((settings.skyBright ?? 100) / 100));
  }, [settings.corners, settings.density, settings.highContrast, settings.underlineLinks, settings.skyFx, settings.showBanner, settings.showPromo, settings.skyBright]);
  useEffect(() => { document.documentElement.classList.toggle('reduce-motion', !!settings.reduceMotion); }, [settings.reduceMotion]);
  useEffect(() => { document.documentElement.classList.toggle('no-views', settings.showViews === false); }, [settings.showViews]);
  useEffect(() => {
    const ar = settings.language === 'ar';
    document.documentElement.lang = ar ? 'ar' : 'en';
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
  }, [settings.language]);
  useEffect(() => { document.documentElement.classList.toggle('spoiler-on', !!settings.spoilerMode); }, [settings.spoilerMode]);

  // Tap a blurred card once to reveal it (hover/focus also reveal on desktop).
  useEffect(() => {
    if (!settings.spoilerMode) return undefined;
    const onClick = (e) => {
      const card = e.target.closest?.('.video-card, .spoiler-item');
      if (card && !card.classList.contains('revealed')) {
        e.preventDefault(); e.stopPropagation();
        document.querySelectorAll('.revealed').forEach((n) => n !== card && n.classList.remove('revealed'));
        card.classList.add('revealed');
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [settings.spoilerMode]);

  const value = useMemo(() => ({ language: 'en', accent: 'gold', textSize: 'md', ...settings, sky: normSky(settings.sky), setSpoilerMode, setLanguage, setSetting }), [settings, setSpoilerMode, setLanguage, setSetting]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
