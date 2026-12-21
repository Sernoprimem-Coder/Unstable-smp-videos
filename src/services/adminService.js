// Owner tools: add / edit / remove videos from inside the app, with no GitHub and no code.
// The changes are one small document in Firestore (archive/overrides). Everybody can read it (the app applies it on top of the
// built-in videos); only the owner's Google account can write it (see firestore.rules). Nothing here needs a server.
import { APP_CONFIG } from '../app/AppConfig';
import { extractVideoId, getWatchUrl } from './youtubeService';

const CFG = APP_CONFIG.push?.firebase || {};
export const adminAvailable = () => !!(CFG.apiKey && CFG.projectId && CFG.appId);
export const COLS = ['videos', 'creators', 'arcs', 'characters', 'events', 'locations', 'maps', 'wiki', 'summaries', 'updates'];
export const emptyCol = () => ({ added: [], removed: [], edited: {} });
const CACHE_KEY = 'ua:overrides';

const docUrl = () => `https://firestore.googleapis.com/v1/projects/${CFG.projectId}/databases/(default)/documents/archive/overrides?key=${CFG.apiKey}`;

function normCol(o) {
  return {
    added: Array.isArray(o?.added) ? o.added.filter((v) => v && v.id) : [],
    removed: Array.isArray(o?.removed) ? o.removed.filter((x) => typeof x === 'string') : [],
    edited: o?.edited && typeof o.edited === 'object' && !Array.isArray(o.edited) ? o.edited : {},
  };
}
// { c: { videos: {added, removed, edited}, arcs: {...}, ... } }. The first version only handled videos at the top level; still understood.
export function normalize(o) {
  const src = o?.c && typeof o.c === 'object' ? o.c : {};
  const c = {};
  COLS.forEach((k) => { c[k] = normCol(src[k]); });
  if (!o?.c && (o?.added || o?.removed || o?.edited)) c.videos = normCol(o);
  // "send a notification" requests from Owner tools; scripts/send-push.py sends them
  const notify = Array.isArray(o?.notify) ? o.notify.filter((n) => n && n.rid && n.id) : [];
  // site-wide looks chosen by the owner (Owner tools > Overview). arcStyle: 'grid' = title bar + every video, 'cover' = big title over a picture mosaic, 'side' = title next to all the pictures, bright
  const site = { arcStyle: ['grid','cover','side'].includes(o?.site?.arcStyle) ? o.site.arcStyle : 'grid' };
  // the log of owner changes (Owner tools > History): every save with what it changed, so each can be undone
  const history = Array.isArray(o?.history) ? o.history.filter((h) => h && h.id && Array.isArray(h.ops)).slice(-250) : [];
  return { c, notify, site, history };
}
export const EMPTY = normalize(null);

export function cachedOverrides() {
  try { return normalize(JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')); } catch { return EMPTY; }
}
function remember(o) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(o)); } catch { /* storage full or blocked */ } }

export async function loadOverrides() {
  if (!adminAvailable()) return EMPTY;
  try {
    const res = await fetch(docUrl(), { cache: 'no-store' });
    if (res.status === 404) { remember(EMPTY); return EMPTY; }
    if (!res.ok) return null;                       // could not reach it: keep whatever the app already has
    const d = await res.json();
    const raw = d.fields?.data?.stringValue;
    const o = normalize(raw ? JSON.parse(raw) : null);
    remember(o);
    return o;
  } catch { return null; }
}

export async function saveOverrides(overrides, idToken) {
  const body = JSON.stringify(overrides);
  if (body.length > 900000) throw new Error('Too many saved changes for one document. Export a backup and ask for help.');
  const res = await fetch(docUrl(), {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ fields: { data: { stringValue: body }, updatedAt: { timestampValue: new Date().toISOString() } } }),
  });
  if (res.status === 401 || res.status === 403) throw new Error('This Google account is not allowed to change the archive.');
  if (!res.ok) throw new Error(`Could not save (${res.status}).`);
  remember(overrides);
  window.dispatchEvent(new CustomEvent('ua:overrides', { detail: overrides }));
}

// ---- Google sign-in (Firebase Auth, loaded only on the admin page) ----
let loading = null;
function sdk() {
  if (!adminAvailable()) return Promise.reject(new Error('Firebase is not set up.'));
  if (!loading) {
    loading = (async () => {
      const [{ initializeApp, getApps }, a] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
      const app = getApps()[0] || initializeApp(CFG);
      return { a, auth: a.getAuth(app) };
    })();
    loading.catch(() => { loading = null; });
  }
  return loading;
}
export async function watchUser(cb) { const { a, auth } = await sdk(); return a.onAuthStateChanged(auth, cb); }
export async function signIn() { const { a, auth } = await sdk(); await a.signInWithPopup(auth, new a.GoogleAuthProvider()); }
export async function signOutUser() { const { a, auth } = await sdk(); await a.signOut(auth); }
export async function getIdToken() {
  const { auth } = await sdk();
  if (!auth.currentUser) throw new Error('Sign in first.');
  return auth.currentUser.getIdToken();
}

// Title and channel of a YouTube link through YouTube's public oEmbed (no key). Upload date and length are not available there.
export async function fetchVideoInfo(link) {
  const id = extractVideoId((link || '').trim());
  if (!id) throw new Error('That does not look like a YouTube link.');
  const out = { id, title: '', author: '', authorUrl: '' };
  try {
    const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(getWatchUrl(id))}&format=json`);
    if (res.ok) {
      const d = await res.json();
      out.title = d.title || ''; out.author = d.author_name || ''; out.authorUrl = d.author_url || '';
    }
  } catch { /* fill the form by hand */ }
  return out;
}
