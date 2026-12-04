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
  })());
});

self.addEventListener('message', (event) => {
  const d = event.data;
  if (d === 'SKIP_WAITING') { self.skipWaiting(); return; }
  if (!d || typeof d !== 'object') return;
  if (d.type === 'NOTIFY_ENABLE') event.waitUntil(setState({ enabled: true, lang: d.lang || 'en', seen: d.seen || [] }));
  else if (d.type === 'NOTIFY_DISABLE') event.waitUntil(setState({ enabled: false, seen: [] }));
  else if (d.type === 'SET_LANG') event.waitUntil(getState().then((st) => setState({ ...st, lang: d.lang === 'ar' ? 'ar' : 'en' })));
  else if (d.type === 'CHECK_NEW') event.waitUntil(checkNew(d.lang));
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
   The sender (scripts/send-push.py) sends a data-only message: title, body_en, body_ar, url, icon, badge, image, tag.
   This worker shows it, even when the app is closed, in the language saved by the page. */
self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    let p = {};
    try { p = event.data ? event.data.json() : {}; } catch { try { p = { data: { title: event.data.text() } }; } catch { /* ignore */ } }
    const d = (p && p.data) || p || {};
    const n = (p && p.notification) || {};
    const state = await getState();
    const ar = state.lang === 'ar';
    await self.registration.showNotification(d.title || n.title || 'Unstable Archive', {
      body: (ar ? d.body_ar : d.body_en) || d.body || n.body || '',
      icon: new URL('icons/notify-icon-192.png', scope).href,
      badge: d.badge || new URL('icons/badge-96.png', scope).href,
      image: d.image || undefined,
      tag: d.tag || undefined,
      dir: ar ? 'rtl' : 'ltr',
      lang: ar ? 'ar' : 'en',
      data: { url: d.url || scope },
    });
  })());
});

self.addEventListener('periodicsync', (event) => { if (event.tag === 'ua-new-videos') event.waitUntil(checkNew()); });

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || scope;
  event.waitUntil((async () => {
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
