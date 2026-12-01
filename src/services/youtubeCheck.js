// "Check YouTube now" for the owner panel: asks YouTube (Data API v3) for the newest uploads of the creators' channels.
// The API key is typed into the panel once and stays in this browser only. Restrict it to this website in Google Cloud.
import { parseIsoDuration } from './youtubeService';

const KEY_STORE = 'ua:ytkey';
const PL_STORE = 'ua:ytuploads';

export const getKey = () => { try { return localStorage.getItem(KEY_STORE) || ''; } catch { return ''; } };
export const setKey = (k) => { try { if (k) localStorage.setItem(KEY_STORE, k.trim()); else localStorage.removeItem(KEY_STORE); } catch { /* blocked */ } };

const STORY = /unstable\s*(?:smp|server|universe)/i;
const SHORT = /(?<![a-z0-9])(?:usmp|u[\s-]smp)(?![a-z0-9])/i;
export const looksUnstable = (text) => STORY.test(text) || SHORT.test(text);

export function fmtDuration(sec) {
  const h = Math.floor(sec / 3600); const m = Math.floor((sec % 3600) / 60); const s = sec % 60;
  const two = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

async function api(path, params, key) {
  const res = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams({ ...params, key })}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const reason = data?.error?.errors?.[0]?.reason || '';
    const msg = data?.error?.message || `YouTube answered ${res.status}`;
    if (reason === 'quotaExceeded') throw new Error('YouTube\'s daily limit for this key is used up. Try again tomorrow.');
    if (reason === 'keyInvalid' || /API key not valid/i.test(msg)) throw new Error('That API key is not valid.');
    if (/has not been used|is disabled|accessNotConfigured/i.test(msg)) throw new Error('Turn on "YouTube Data API v3" for this key in Google Cloud first.');
    throw new Error(msg.replace(/<[^>]*>/g, '').slice(0, 200));
  }
  return data;
}

async function uploadsOf(c, key) {
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(PL_STORE) || '{}'); } catch { /* ignore */ }
  if (cache[c.id]) return cache[c.id];
  const d = await api('channels', c.channelId ? { part: 'contentDetails', id: c.channelId } : { part: 'contentDetails', forHandle: c.handle }, key);
  const pl = d.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!pl) throw new Error(`Could not find the YouTube channel of ${c.name}.`);
  try { localStorage.setItem(PL_STORE, JSON.stringify({ ...JSON.parse(localStorage.getItem(PL_STORE) || '{}'), [c.id]: pl })); } catch { /* ignore */ }
  return pl;
}


// ---- which channels to check (kept in this browser): the creators' channels plus any others you add ----
const CH_STORE = 'ua:ytchannels';
export function loadChannelPrefs() {
  try {
    const o = JSON.parse(localStorage.getItem(CH_STORE) || '{}');
    return { off: Array.isArray(o.off) ? o.off : [], extras: Array.isArray(o.extras) ? o.extras : [] };
  } catch { return { off: [], extras: [] }; }
}
export function saveChannelPrefs(p) { try { localStorage.setItem(CH_STORE, JSON.stringify(p)); } catch { /* blocked */ } }
export const channelsFrom = (creators, prefs) => [
  ...creators.filter((c) => c.handle || c.channelId).map((c) => ({ id: c.id, name: c.name, handle: c.handle, channelId: c.channelId, creatorId: c.id, extra: false })),
  ...prefs.extras.map((x) => ({ ...x, extra: true })),
];

export function parseChannelInput(input) {
  const t = String(input || '').trim();
  let m = t.match(/youtube\.com\/channel\/(UC[\w-]{22})/i);
  if (m) return { channelId: m[1] };
  m = t.match(/youtube\.com\/(@[^/?#\s]+)/i);
  if (m) { try { return { handle: decodeURIComponent(m[1]) }; } catch { return { handle: m[1] }; } }
  if (/^UC[\w-]{22}$/.test(t)) return { channelId: t };
  if (/^@?[\w.-]{3,}$/.test(t)) return { handle: t.startsWith('@') ? t : `@${t}` };
  return null;
}
export async function resolveChannel(input, key) {
  const p = parseChannelInput(input);
  if (!p) throw new Error('Paste a channel link or a handle like @name.');
  const d = await api('channels', { part: 'snippet,contentDetails', ...(p.channelId ? { id: p.channelId } : { forHandle: p.handle }) }, key);
  const it = d.items?.[0];
  if (!it) throw new Error('No YouTube channel found for that.');
  return { name: it.snippet?.title || p.handle || p.channelId, handle: it.snippet?.customUrl || p.handle || '', channelId: it.id };
}

// Newest uploads of every channel in the list (videos and streams; Shorts of a minute or less are left out), newest first.
export async function checkChannels(channels, key, perChannel = 12) {
  const usable = channels.filter((c) => c.handle || c.channelId);
  const lists = await Promise.all(usable.map(async (c) => {
    const pl = await uploadsOf(c, key);
    const d = await api('playlistItems', { part: 'snippet,contentDetails', playlistId: pl, maxResults: String(perChannel) }, key);
    return (d.items || []).map((it) => ({
      id: it.contentDetails?.videoId, creatorId: c.creatorId || c.id, channelName: c.name, title: it.snippet?.title || '',
      uploadDate: String(it.contentDetails?.videoPublishedAt || it.snippet?.publishedAt || '').slice(0, 10),
      description: it.snippet?.description || '',
    })).filter((v) => v.id && v.title !== 'Private video' && v.title !== 'Deleted video');
  }));
  const seen = new Set();
  const all = lists.flat().filter((v) => !seen.has(v.id) && seen.add(v.id));
  const seconds = {};
  for (let i = 0; i < all.length; i += 50) {
    const d = await api('videos', { part: 'contentDetails', id: all.slice(i, i + 50).map((v) => v.id).join(',') }, key);
    (d.items || []).forEach((v) => { seconds[v.id] = parseIsoDuration(v.contentDetails?.duration); });
  }
  return all
    .map((v) => ({ ...v, seconds: seconds[v.id] || 0, duration: seconds[v.id] ? fmtDuration(seconds[v.id]) : '', likely: looksUnstable(`${v.title} ${v.description}`) }))
    .filter((v) => v.seconds === 0 || v.seconds > 60)
    .sort((a, b) => String(b.uploadDate).localeCompare(String(a.uploadDate)));
}
