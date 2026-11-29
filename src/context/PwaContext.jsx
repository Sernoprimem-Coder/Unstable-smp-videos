import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';

export const PwaContext = createContext(null);

const isStandaloneNow = () => {
  try { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch { return false; }
};
const detectPlatform = () => {
  const ua = navigator.userAgent || '';
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const safariDesktop = /^((?!chrome|android|crios|fxios).)*safari/i.test(ua) && !iOS;
  const firefox = /firefox|fxios/i.test(ua);
  return { iOS, android, safariDesktop, firefox };
};

// Install prompt, online state and service-worker updates, shared across the app.
export function PwaProvider({ children }) {
  const deferred = useRef(typeof window !== 'undefined' ? window.__uaInstall || null : null);
  const [canInstall, setCanInstall] = useState(!!deferred.current);
  const [installed, setInstalled] = useState(isStandaloneNow());
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [updateReady, setUpdateReady] = useState(false);
  const waiting = useRef(null);
  const platform = useMemo(detectPlatform, []);

  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); deferred.current = e; window.__uaInstall = e; setCanInstall(true); };
    const onInstalled = () => { deferred.current = null; window.__uaInstall = null; setCanInstall(false); setInstalled(true); };
    const on = () => setOnline(true); const off = () => setOnline(false);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    const mq = window.matchMedia?.('(display-mode: standalone)');
    const onMq = () => setInstalled(isStandaloneNow());
    mq?.addEventListener?.('change', onMq);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', on); window.removeEventListener('offline', off);
      mq?.removeEventListener?.('change', onMq);
    };
  }, []);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return undefined;
    let reloading = false;
    const onCtl = () => { if (reloading || !waiting.current) return; reloading = true; window.location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange', onCtl);
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then((reg) => {
      const track = (sw) => sw.addEventListener('statechange', () => {
        if (sw.state === 'installed' && navigator.serviceWorker.controller) { waiting.current = sw; setUpdateReady(true); }
      });
      if (reg.waiting && navigator.serviceWorker.controller) { waiting.current = reg.waiting; setUpdateReady(true); }
      reg.addEventListener('updatefound', () => reg.installing && track(reg.installing));
      const check = () => reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    }).catch(() => {});
    return () => navigator.serviceWorker.removeEventListener('controllerchange', onCtl);
  }, []);

  const install = useCallback(async () => {
    const ev = deferred.current;
    if (!ev) return 'unavailable';
    ev.prompt();
    const { outcome } = await ev.userChoice;
    deferred.current = null; window.__uaInstall = null; setCanInstall(false);
    return outcome;
  }, []);
  const applyUpdate = useCallback(() => { waiting.current ? waiting.current.postMessage('SKIP_WAITING') : window.location.reload(); }, []);

  const value = useMemo(() => ({ canInstall, installed, online, updateReady, platform, install, applyUpdate }), [canInstall, installed, online, updateReady, platform, install, applyUpdate]);
  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}
