import { useEffect, useState } from 'react';

// Episode information from the Unstable Universe Wiki (Fandom, text under CC BY-SA).
// It is read live from the wiki when an episode is opened and remembered on this device for a week.
const BASE = 'https://unstable-universe-mc.fandom.com';
const KEY = 'ua:wiki:v2';
const WEEK = 7 * 24 * 3600 * 1000;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (id, d) => { try { const all = read(); all[id] = { t: Date.now(), d }; const keep = Object.entries(all).sort((a, b) => b[1].t - a[1].t).slice(0, 120); localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(keep))); } catch { /* storage full or blocked */ } };

export const wikiUrl = (title) => `${BASE}/wiki/${encodeURIComponent(String(title).trim().replace(/ /g, '_'))}`;

const clip = (text, n) => {
  if (text.length <= n) return text;
  const cut = text.slice(0, n);
  const i = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return i > n * 0.5 ? cut.slice(0, i + 1) : `${cut.trimEnd()}…`;
};
// The page text is "intro \n== Section ==\n body ...": keep the intro and the Plot section.
export function parseExtract(extract) {
  const parts = String(extract).replace(/\r/g, '').split(/\n=+ *([^=\n]+?) *=+\n/);
  const intro = (parts[0] || '').replace(/\s+/g, ' ').trim();
  let plot = '';
  for (let i = 1; i < parts.length; i += 2) if (/^plot$/i.test(parts[i].trim())) { plot = (parts[i + 1] || '').replace(/\s+/g, ' ').trim(); break; }
  return { intro: clip(intro, 320), plot: clip(plot, 560) };
}

export default function useWikiInfo(video, expectedN = null) {
  const [state, setState] = useState({ status: 'loading' });
  useEffect(() => {
    let dead = false;
    const hit = read()[video.id];
    if (hit && Date.now() - hit.t < WEEK) { setState({ status: 'ok', ...hit.d }); return undefined; }
    setState({ status: 'loading' });
    const url = `${BASE}/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=wiki&redirects=1&format=json&origin=*&titles=${encodeURIComponent(video.title)}`;
    fetch(url).then((r) => r.json()).then((j) => {
      const p = Object.values(j?.query?.pages || {})[0];
      if (!p || p.missing !== undefined || !p.extract) throw new Error('no page');
      const ord = String(p.extract).match(/(\d+)(?:st|nd|rd|th)\s+episode/i);   // "... is the 166th episode ..."
      if (expectedN != null && ord && +ord[1] !== expectedN) throw new Error('another episode');   // a similar title, an older episode: never show it
      const d = parseExtract(p.extract);
      if (!d.intro && !d.plot) throw new Error('empty');
      save(video.id, d);
      if (!dead) setState({ status: 'ok', ...d });
    }).catch(() => { if (!dead) setState({ status: 'none' }); });
    return () => { dead = true; };
  }, [video.id, video.title, expectedN]);
  return state;
}
