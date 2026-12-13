import { useCallback, useEffect, useState } from 'react';
import useSettings from './useSettings';
import { APP_CONFIG } from '../app/AppConfig';
import { pushEnabled, enablePush, refreshPush, disablePush } from '../services/pushService';

const KEY = APP_CONFIG.storageKeys.notify;
const POLL_MS = 5 * 60 * 1000;
const supported = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
const read = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const remember = (on) => { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* ignore */ } };

const worker = () => navigator.serviceWorker.ready;
// Asks the worker to bring the newest video's notification back if it vanished (device restarted), now and in the background where the browser allows.
function keepAlive(reg) {
  reg.active?.postMessage({ type: 'KEEP' });
  try { reg.periodicSync?.register('ua-keep', { minInterval: 30 * 60 * 1000 })?.catch(() => {}); } catch { /* not supported: it still happens at every push and every app start */ }
}
async function latest() {
  try { return (await (await fetch(`${import.meta.env.BASE_URL}latest.json`, { cache: 'no-store' })).json()).videos || []; } catch { return []; }
}

// Two modes:
//  * push  (AppConfig.push Firebase settings filled in): real push through Firebase Cloud Messaging, arrives even when the app is closed.
//  * local (no Firebase settings): the worker checks latest.json while the app is open (and in the background where Chrome allows it).
export default function useNewVideoNotifications() {
  const { language } = useSettings();
  const push = pushEnabled();
  const [on, setOn] = useState(read);
  const [permission, setPermission] = useState(() => (supported() ? Notification.permission : 'unsupported'));
  const [busy, setBusy] = useState(false);

  // push mode: keep this device's token and language fresh whenever the app opens (silent, no prompt)
  useEffect(() => {
    if (!push || !supported() || !on || Notification.permission !== 'granted') return;
    refreshPush(language).catch(() => {});
    worker().then((reg) => { reg.active?.postMessage({ type: 'SET_LANG', lang: language }); keepAlive(reg); }).catch(() => {});
  }, [push, on, language]);

  const enable = useCallback(async () => {
    if (!supported() || busy) return false;
    setBusy(true);
    try {
      if (push) {
        const ok = await enablePush(language);
        setPermission(Notification.permission);
        setOn(ok); remember(ok);
        if (ok) { try { const reg = await worker(); reg.active?.postMessage({ type: 'SET_LANG', lang: language }); keepAlive(reg); } catch { /* ignore */ } }
        return ok;
      }
      const result = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      setPermission(result);
      if (result !== 'granted') return false;
      const reg = await worker();
      const seen = (await latest()).map((v) => v.id); // everything already out is "seen": no flood of old videos
      reg.active?.postMessage({ type: 'NOTIFY_ENABLE', lang: language, seen });
      try { await reg.periodicSync?.register('ua-new-videos', { minInterval: 60 * 60 * 1000 }); } catch { /* foreground checks still work */ }
      remember(true); setOn(true);
      return true;
    } catch { return false; } finally { setBusy(false); }
  }, [push, language, busy]);

  const disable = useCallback(async () => {
    remember(false); setOn(false);
    if (!supported()) return;
    try {
      if (push) { await disablePush(); return; }
      const reg = await worker();
      reg.active?.postMessage({ type: 'NOTIFY_DISABLE' });
      await reg.periodicSync?.unregister('ua-new-videos');
    } catch { /* ignore */ }
  }, [push]);

  // shows a sample notification from the newest video (a local one: proves the icon, picture and text look right)
  const test = useCallback(async () => {
    const reg = await worker();
    const v = (await latest())[0];
    reg.active?.postMessage({ type: 'TEST_NOTIFY', video: v, lang: language });
  }, [language]);

  // asks the worker to show the same sample notification after one minute, so you can close the app and watch it arrive
  const testLater = useCallback(async () => {
    const reg = await worker();
    const v = (await latest())[0];
    reg.active?.postMessage({ type: 'TEST_NOTIFY_LATER', delay: 60 * 1000, video: v, lang: language });
  }, [language]);

  // local mode only: while the app is open, check on load, when you come back to the tab, and every few minutes
  useEffect(() => {
    if (push || !on || permission !== 'granted' || !supported()) return undefined;
    const check = () => { worker().then((reg) => reg.active?.postMessage({ type: 'CHECK_NEW', lang: language })).catch(() => {}); };
    check();
    const id = setInterval(check, POLL_MS);
    const vis = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); };
  }, [push, on, permission, language]);

  return { supported: supported(), push, permission, on: on && permission === 'granted', busy, enable, disable, test, testLater };
}
