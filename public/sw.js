/* Unstable Archive service worker.
   __BUILD_ID__ and __PRECACHE__ are filled in by the build (see vite.config.js).
   - App shell + hashed assets: precached, so the app opens offline.
   - Navigations: network first, falling back to the cached shell.
   - Thumbnails (YouTube/other images): stale-while-revalidate, capped. */
const BUILD = '__BUILD_ID__';
const PRECACHE = '__PRECACHE__';
const SHELL = `ua-${BUILD}-shell`;
const IMAGES = 'ua-images';
const MAX_IMAGES = 250;
const MATCH = { ignoreVary: true }; // dev/preview servers send Vary: Origin, which would miss module-script requests
const scope = self.registration.scope; // always ends with "/"

self.addEventListener('install', (event) => {
  const list = Array.isArray(PRECACHE) ? PRECACHE : [];
  event.waitUntil(
    caches.open(SHELL).then((cache) => Promise.all(list.concat(['./']).map((u) => cache.add(new Request(new URL(u, scope).href, { cache: 'reload' })).catch(() => null)))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('ua-') && k !== SHELL && k !== IMAGES).map((k) => caches.delete(k)));
    await self.clients.claim();
    try { await keepVisible(); } catch { /* ignore */ }
  })());
});

self.addEventListener('message', (event) => {
  const d = event.data;
  if (d === 'SKIP_WAITING') { self.skipWaiting(); return; }
  if (!d || typeof d !== 'object') return;
  if (d.type === 'NOTIFY_ENABLE') event.waitUntil(setState({ enabled: true, lang: d.lang || 'en', seen: d.seen || [] }));
  else if (d.type === 'NOTIFY_DISABLE') event.waitUntil(setState({ enabled: false, seen: [] }));
  else if (d.type === 'SET_LANG') event.waitUntil(getState().then((st) => setState({ ...st, lang: d.lang === 'ar' ? 'ar' : 'en' })));
  else if (d.type === 'CHECK_NEW') event.waitUntil(checkNew(d.lang).then(keepVisible));
  else if (d.type === 'KEEP') event.waitUntil(keepVisible());
  else if (d.type === 'ACTED') event.waitUntil(markActed(d.id));
  else if (d.type === 'TEST_NOTIFY') event.waitUntil(testNotify(d.video, d.lang));
  else if (d.type === 'TEST_NOTIFY_LATER') event.waitUntil(new Promise((resolve) => setTimeout(resolve, Math.min(Math.max(+d.delay || 60000, 1000), 240000))).then(() => testNotify(d.video, d.lang)));
});

/* ---- New-video notifications ----
   latest.json (written at build time) lists the newest videos. The page asks for a check whenever it is open, and
   Chrome can also wake this worker in the background ("periodicsync", installed app, best effort).
   State (on/off, language, ids already announced) lives in the Cache API because a worker has no localStorage. */
const NOTIFY = 'ua-notify';
const STATE_KEY = new URL('./__notify-state', scope).href;
async function getState() {
  try { const hit = await (await caches.open(NOTIFY)).match(STATE_KEY); return hit ? await hit.json() : { enabled: false, seen: [] }; } catch { return { enabled: false, seen: [] }; }
}
async function setState(state) { await (await caches.open(NOTIFY)).put(STATE_KEY, new Response(JSON.stringify(state), { headers: { 'content-type': 'application/json' } })); }

function show(v, lang) {
  const ar = lang === 'ar';
  return self.registration.showNotification(v.title, {
    body: ar ? `رفعه ${v.creator}` : `Uploaded by ${v.creator}`,
    icon: new URL('icons/notify-icon-192.png', scope).href,
    badge: new URL('icons/badge-96.png', scope).href,
    image: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
    tag: `video-${v.id}`,
    dir: ar ? 'rtl' : 'ltr',
    lang: ar ? 'ar' : 'en',
    data: { url: new URL(`#/videos/${v.id}`, scope).href },
  });
}

async function checkNew(lang) {
  const state = await getState();
  if (!state.enabled) return;
  let list;
  try { list = (await (await fetch(new URL('latest.json', scope).href, { cache: 'no-store' })).json()).videos || []; } catch { return; }
  const seen = new Set(state.seen || []);
  const fresh = list.filter((v) => !seen.has(v.id));
  if (!fresh.length) return;
  for (const v of fresh.slice(0, 3).reverse()) await show(v, lang || state.lang); // newest shows last = on top
  list.forEach((v) => seen.add(v.id));
  await setState({ ...state, lang: lang || state.lang, seen: [...seen].slice(-100) });
}
async function testNotify(video, lang) {
  const v = video || { id: 'dQw4w9WgXcQ', title: 'Test notification', creator: 'Unstable Archive' };
  await show({ ...v, id: v.id }, lang);
}

/* ---- Real push (Firebase Cloud Messaging) ----
   The sender (scripts/send-push.py and scripts/send-reminder.py) sends a data-only message: title, body_en, body_ar, url, icon, badge,
   image, tag, and for videos also videoId, creator, at (when it came out, in ms) and kind (video | reminder | nudge | digest).
   This worker shows it, even when the app is closed, in the language saved by the page.
   The line "Creator . Uploaded 3 hours ago" is worked out here, when the notification is shown, so it is always right. */
const HOUR = 3600000;
const arCount = (n, one, two, few) => (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${one}`);
function agoText(at, ar) {
  const min = Math.max(0, Math.round((Date.now() - at) / 60000));
  if (min < 1) return ar ? 'الآن' : 'just now';
  if (min < 60) return ar ? `قبل ${arCount(min, 'دقيقة', 'دقيقتين', 'دقائق')}` : `${min} minute${min === 1 ? '' : 's'} ago`;
  const h = Math.round(min / 60);
  if (h < 48) return ar ? `قبل ${arCount(h, 'ساعة', 'ساعتين', 'ساعات')}` : `${h} hour${h === 1 ? '' : 's'} ago`;
  const days = Math.round(h / 24);
  return ar ? `قبل ${arCount(days, 'يوم', 'يومين', 'أيام')}` : `${days} days ago`;
}

// The notification a video push turns into: picture, creator picture as the icon, "Uploaded 3 hours ago", Watch now / Later buttons.
function videoOptions(d, ar) {
  const at = Number(d.at) || 0;
  // A video notification is just: the title (with the creator's name next to it) and under it how long ago it came out.
  const lines = at && d.creator && d.videoId ? [ar ? `نُشر ${agoText(at, true)}` : `Uploaded ${agoText(at, false)}`] : [ar ? d.body_ar : d.body_en];
  const o = {
    body: lines.filter(Boolean).join('\n') || d.body || '',
    icon: d.icon || new URL('icons/notify-icon-192.png', scope).href,
    badge: d.badge || new URL('icons/badge-96.png', scope).href,
    image: d.image || undefined,
    tag: d.tag || undefined,
    dir: ar ? 'rtl' : 'ltr',
    lang: ar ? 'ar' : 'en',
    vibrate: [200, 100, 200],
    data: { url: d.url || scope, id: d.videoId || '', kind: d.kind || '' },
  };
  if (at) o.timestamp = at;                          // Android shows the real time the video came out
  if (o.tag) o.renotify = d.renotify !== '0';        // a reminder with the same tag still makes a sound
  if (d.videoId && (d.kind === 'video' || d.kind === 'reminder' || !d.kind)) {   // not for the throwback and weekend pick
    o.requireInteraction = true;                     // stays on screen until you act on it (desktop)
    // no buttons: the picture gets all the room; tapping the notification opens the video
  }
  return o;
}

async function markActed(id) {
  if (!id) return;
  const st = await getState();
  await setState({ ...st, acted: [...new Set([...(st.acted || []), id])].slice(-50) });
}
async function rememberLast(d, title) {
  const st = await getState();
  await setState({ ...st, last: { id: d.videoId, title, creator: d.creator || '', at: Number(d.at) || Date.now(), image: d.image, icon: d.icon, badge: d.badge, url: d.url, tag: d.tag } });
}

// Android and other systems forget notifications when the device restarts. Whenever this worker wakes up (a push, a background sync,
// the app opening) and the newest video's notification is no longer on screen and you have not acted on it, show it again, quietly.
// Browsers cannot see a restart, so this is the closest to YouTube: it comes back at the next wake-up (the reminders are one).
async function keepVisible() {
  if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') return;
  const st = await getState();
  const l = st.last;
  if (!l || (st.acted || []).includes(l.id) || Date.now() - (l.at || 0) > 24 * HOUR) return;
  const shown = await self.registration.getNotifications();
  if (shown.some((n) => n.data && n.data.id === l.id)) return;
  const ar = st.lang === 'ar';
  const o = videoOptions({ ...l, videoId: l.id, kind: 'again', body_en: 'Still waiting for you', body_ar: 'ما زال بانتظارك' }, ar);
  delete o.renotify; delete o.vibrate;
  await self.registration.showNotification(l.title, { ...o, silent: true });
}

self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    let p = {};
    try { p = event.data ? event.data.json() : {}; } catch { try { p = { data: { title: event.data.text() } }; } catch { /* ignore */ } }
    const d = (p && p.data) || p || {};
    const n = (p && p.notification) || {};
    const st = await getState();
    const base = d.title || n.title || 'Unstable Archive';
    const title = d.creator && d.videoId && d.at ? `${d.creator} · ${base}` : base;   // creator name next to the title
    await self.registration.showNotification(title, videoOptions({ body: n.body, ...d }, st.lang === 'ar'));
    if (d.videoId && (d.kind === 'video' || d.kind === 'reminder' || !d.kind)) await rememberLast(d, title);
  })());
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'ua-new-videos') event.waitUntil(checkNew().then(keepVisible));
  else if (event.tag === 'ua-keep') event.waitUntil(keepVisible());
});

// Swiping a notification away counts as "seen": it is not shown again (the next reminder from the server still arrives).
self.addEventListener('notificationclose', (event) => { event.waitUntil(markActed(event.notification.data && event.notification.data.id)); });

const withPlay = (url) => (url.includes('#/videos/') && !url.includes('play=') ? `${url}${url.includes('?') ? '&' : '?'}play=1` : url);
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const url = withPlay(data.url || scope);
  event.waitUntil((async () => {
    await markActed(data.id);
    if (event.action === 'later') return;
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const mine = all.find((c) => c.url.startsWith(scope));
    if (mine) { await mine.focus(); if ('navigate' in mine) { try { await mine.navigate(url); } catch { /* ignore */ } } return; }
    await self.clients.openWindow(url);
  })());
});

async function trim(cache) {
  const keys = await cache.keys();
  if (keys.length > MAX_IMAGES) await Promise.all(keys.slice(0, keys.length - MAX_IMAGES).map((k) => cache.delete(k)));
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(SHELL);
        cache.put(new URL('./', scope).href, fresh.clone());
        return fresh;
      } catch {
        return (await caches.match(new URL("./", scope).href, MATCH)) || (await caches.match(req, MATCH)) || Response.error();
      }
    })());
    return;
  }

  if (url.origin === self.location.origin) {
    if (!url.href.startsWith(scope)) return;
    if (url.pathname.endsWith('/latest.json') || url.pathname.endsWith('/comments-config.json')) { event.respondWith(fetch(req, { cache: 'no-store' }).catch(() => Response.error())); return; }
    event.respondWith((async () => {
      const hit = await caches.match(req, MATCH);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok) (await caches.open(SHELL)).put(req, res.clone());
        return res;
      } catch { return Response.error(); }
    })());
    return;
  }

  if (req.destination === 'image' && !url.hostname.endsWith('ggpht.com')) { // comment avatars would push thumbnails out
    event.respondWith((async () => {
      const cache = await caches.open(IMAGES);
      const hit = await cache.match(req);
      const net = fetch(req).then((res) => { if (res.ok || res.type === 'opaque') { cache.put(req, res.clone()).then(() => trim(cache)); } return res; }).catch(() => hit);
      return hit || net;
    })());
  }
});
