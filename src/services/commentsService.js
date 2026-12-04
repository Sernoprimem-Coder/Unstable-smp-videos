// YouTube comments, read straight from the YouTube Data API (works on any static host, including a dragged dist folder).
// The key is read at runtime from comments-config.json, so it can be changed without rebuilding.
const API = 'https://www.googleapis.com/youtube/v3/';
const TTL = 55 * 1000; // a little under the 1-minute refresh, so each refresh gets new data
const cache = new Map();
let keyPromise;

const fail = (code) => Object.assign(new Error(code), { code });

function getKey() {
  keyPromise ||= fetch(`${import.meta.env.BASE_URL}comments-config.json`, { cache: 'no-store' })
    .then((r) => r.json())
    .then((c) => { if (!c.apiKey?.trim()) throw fail('no_key'); return c.apiKey.trim(); })
    .catch((e) => { keyPromise = null; throw e.code ? e : fail('no_key'); });
  return keyPromise;
}

// Same request within a minute = instant, from memory. Identical requests in flight are shared.
function get(path, params, force = false) {
  const id = `${path}?${new URLSearchParams(params)}`;
  const hit = cache.get(id);
  if (hit && !force && Date.now() - hit.at < TTL) return hit.promise;
  const promise = getKey().then(async (key) => {
    const res = await fetch(`${API}${id}&key=${encodeURIComponent(key)}`).catch(() => { throw fail('failed'); });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    const reason = data.error?.errors?.[0]?.reason;
    if (reason === 'commentsDisabled') throw fail('disabled');
    if (reason === 'quotaExceeded') throw fail('quota');
    if (res.status === 400 || res.status === 403) throw fail('bad_key');
    throw fail('failed');
  });
  cache.set(id, { at: Date.now(), promise });
  promise.catch(() => cache.delete(id));
  return promise;
}

// The channel that uploaded the video (to mark its comments), the view count and the total comment count.
export const getStats = (videoId, force) => get('videos', { part: 'snippet,statistics', id: videoId }, force).then((d) => ({
  owner: d.items?.[0]?.snippet?.channelId || '',
  total: Number(d.items?.[0]?.statistics?.commentCount) || 0,
  views: d.items?.[0] ? Number(d.items[0].statistics?.viewCount) || 0 : null,
}));

function shape(c, owner) {
  const s = c.snippet;
  return {
    id: c.id,
    name: s.authorDisplayName || '',
    icon: s.authorProfileImageUrl || '',
    channel: s.authorChannelUrl || '',
    text: s.textDisplay || '',
    likes: s.likeCount || 0,
    date: s.publishedAt,
    edited: s.updatedAt !== s.publishedAt,
    isOwner: !!owner && s.authorChannelId?.value === owner,
  };
}

const paging = (page) => ({ textFormat: 'plainText', maxResults: '30', ...(page && { pageToken: page }) });

export async function getThreads(videoId, order, page = '', force = false) {
  const [data, info] = await Promise.all([
    get('commentThreads', { part: 'snippet,replies', videoId, order, ...paging(page) }, force),
    getStats(videoId, force),
  ]);
  const items = (data.items || []).map((t) => ({
    ...shape(t.snippet.topLevelComment, info.owner),
    replies: t.snippet.totalReplyCount || 0,
    // The creator's answers that arrive with the thread are shown without any extra click.
    creatorReplies: (t.replies?.comments || []).map((r) => shape(r, info.owner)).filter((r) => r.isOwner).sort((a, b) => a.date.localeCompare(b.date)),
  }));
  return { items, next: data.nextPageToken || '', total: info.total };
}

export async function getReplies(videoId, parentId, page = '') {
  const [data, info] = await Promise.all([get('comments', { part: 'snippet', parentId, ...paging(page) }), getStats(videoId)]);
  return { items: (data.items || []).map((c) => shape(c, info.owner)), next: data.nextPageToken || '' };
}
