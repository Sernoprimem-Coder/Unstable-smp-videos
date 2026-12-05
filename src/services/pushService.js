// Real push (works with the app closed) through Firebase Cloud Messaging (free, no limits).
// Active only when AppConfig.push.firebase + push.vapidKey are filled in. Setup: README > Push notifications.
// Device tokens are stored in Firestore (collection "tokens") through its REST API, so no Firestore SDK is bundled.
// The Firebase SDK is loaded on demand, only when someone turns notifications on.
import { APP_CONFIG } from '../app/AppConfig';

const CFG = APP_CONFIG.push?.firebase || {};
const VAPID = APP_CONFIG.push?.vapidKey || '';
export const pushEnabled = () => !!(CFG.apiKey && CFG.projectId && CFG.messagingSenderId && CFG.appId && VAPID);

let loading = null;
function sdk() {
  if (!pushEnabled()) return Promise.reject(new Error('push not configured'));
  if (!loading) {
    loading = (async () => {
      const [{ initializeApp, getApps }, m] = await Promise.all([import('firebase/app'), import('firebase/messaging')]);
      if (!(await m.isSupported())) throw new Error('push not supported in this browser');
      const app = getApps()[0] || initializeApp(CFG);
      return { m, messaging: m.getMessaging(app) };
    })();
    loading.catch(() => { loading = null; });
  }
  return loading;
}

const docUrl = (token) => `https://firestore.googleapis.com/v1/projects/${CFG.projectId}/databases/(default)/documents/tokens/${encodeURIComponent(token)}?key=${CFG.apiKey}`;

// The creators this device wants to hear about. null = all of them.
export function chosenCreators() {
  try {
    const list = JSON.parse(localStorage.getItem(APP_CONFIG.storageKeys.notifyCreators) || 'null');
    return Array.isArray(list) && list.length ? list : null;
  } catch { return null; }
}

// The PATCH replaces the whole record, so leaving "creators" out means "all creators".
function put(token, lang, creators) {
  const fields = { lang: { stringValue: lang === 'ar' ? 'ar' : 'en' }, updatedAt: { timestampValue: new Date().toISOString() } };
  if (creators) fields.creators = { arrayValue: { values: creators.map((id) => ({ stringValue: id })) } };
  return fetch(docUrl(token), { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fields }) });
}

// Returns false when the database rules do not accept the creator choice yet (the device then gets every creator).
async function save(token, lang) {
  const creators = chosenCreators();
  let res = await put(token, lang, creators);
  let kept = true;
  if (res.status === 403 && creators) { res = await put(token, lang, null); kept = false; }
  if (!res.ok) throw new Error(`could not save the device (${res.status})`);
  return kept;
}

export async function saveCreatorChoice(list, lang) {
  try {
    if (list) localStorage.setItem(APP_CONFIG.storageKeys.notifyCreators, JSON.stringify(list));
    else localStorage.removeItem(APP_CONFIG.storageKeys.notifyCreators);
  } catch { /* storage blocked */ }
  const token = await currentToken();
  if (!token) throw new Error('no token');
  return save(token, lang);
}

async function currentToken() {
  const { m, messaging } = await sdk();
  const registration = await navigator.serviceWorker.ready;
  return m.getToken(messaging, { vapidKey: VAPID, serviceWorkerRegistration: registration });
}

// Asks for permission (if needed), subscribes this device and registers it. Returns true when push is on.
export async function enablePush(lang) {
  if (Notification.permission !== 'granted') await Notification.requestPermission();
  if (Notification.permission !== 'granted') return false;
  const token = await currentToken();
  if (!token) return false;
  await save(token, lang);
  return true;
}

// Silent refresh (no prompt): keeps the stored token and language current. Safe to call on every start.
export async function refreshPush(lang) {
  if (Notification.permission !== 'granted') return false;
  const token = await currentToken();
  if (token) await save(token, lang);
  return !!token;
}

export async function disablePush() {
  const { m, messaging } = await sdk();
  let token = '';
  try { token = await currentToken(); } catch { /* ignore */ }
  if (token) { try { await fetch(docUrl(token), { method: 'DELETE' }); } catch { /* ignore */ } }
  try { await m.deleteToken(messaging); } catch { /* ignore */ }
}
