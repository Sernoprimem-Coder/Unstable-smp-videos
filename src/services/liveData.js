import { APP_CONFIG } from '../app/AppConfig';

// The archive files the bots change (new videos, their summaries, arcs, the wiki cache). The site ships a copy of them, but a new upload must show
// WITHOUT rebuilding the site, so the app also reads the newest copy straight from the repo. That works the same on every site address
// (Netlify, GitHub Pages) and costs no build. If the repo cannot be reached, the copy shipped with the site is used.
const NAMES = ['videos', 'summaries', 'arcs', 'wiki'];
const KEY = 'ua:live-data';
const RAW = (name) => `https://raw.githubusercontent.com/${APP_CONFIG.repo.owner}/${APP_CONFIG.repo.name}/main/src/data/${name}.json`;

export function cachedLive() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}

// { videos, summaries, arcs, wiki } (only the ones that loaded), or null when nothing could be read.
export async function loadLive() {
  const minute = Math.floor(Date.now() / 60000);   // a new address each minute, so GitHub's cache hands over the newest file
  const out = {};
  await Promise.all(NAMES.map(async (name) => {
    try {
      const res = await fetch(`${RAW(name)}?t=${minute}`, { cache: 'no-store' });
      if (!res.ok) return;
      const list = await res.json();
      if (Array.isArray(list) && list.length) out[name] = list;
    } catch { /* offline or blocked: keep what the site shipped */ }
  }));
  if (!Object.keys(out).length) return null;
  try { localStorage.setItem(KEY, JSON.stringify(out)); } catch { /* storage full or blocked */ }
  return out;
}
