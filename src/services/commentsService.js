// YouTube comments, read through a small proxy (Cloudflare Worker) that keeps the API key secret.
// The proxy address is read at runtime from comments-config.json: { "proxy": "https://....workers.dev" }
const TTL = 55 * 1000; // a little under the 1-minute refresh, so each refresh gets new data
const cache = new Map();
let proxyPromise;

const fail = (code) => Object.assign(new Error(code), { code });

function getProxy() {
  proxyPromise ||= fetch(`${import.meta.env.BASE_URL}comments-config.json`, { cache: 'no-store' })
    .then((r) => r.json())
    .then((c) => { if (!/^https:\/\//.test(c.proxy || '')) throw fail('no_key'); return c.proxy.trim().replace(/\/+$/, ''); })
    .catch((e) => { proxyPromise = null; throw e.code ? e : fail('no_key'); });
  return proxyPromise;
}

// Same request within a minute = instant, from memory. Identical requests in flight are shared.
function get(path, params, force = false) {
  const id = `${path}?${new URLSearchParams(params)}`;
  const hit = cache.get(id);
  if (hit && !force && Date.now() - hit.at < TTL) return hit.promise;
  const promise = getProxy().then(async (base) => {
    const res = await fetch(`${base}/${id}`).catch(() => { throw fail('failed'); });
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

// The channel that uploaded the video (to mark its comments), the view count, the comment count and the description.
export const getStats = (videoId, force) => get('videos', { part: 'snippet,statistics', id: videoId }, force).then((d) => ({
  owner: d.items?.[0]?.snippet?.channelId || '',
  total: Number(d.items?.[0]?.statistics?.commentCount) || 0,
  views: d.items?.[0] ? Number(d.items[0].statistics?.viewCount) || 0 : null,
  description: d.items?.[0]?.snippet?.description || '',
  published: d.items?.[0]?.snippet?.publishedAt || '',
}));

// Titles of YouTube videos linked from a description, by id (up to 50 per request).
export const getTitles = (ids) => {
  const list = [...new Set(ids)].slice(0, 50);
  if (!list.length) return Promise.resolve({});
  return get('videos', { part: 'snippet', id: list.join(',') }).then((d) => Object.fromEntries((d.items || []).map((i) => [i.id, i.snippet?.title || ''])));
};

// Subscriber count of a channel, by channel id or by @handle. subs is null when the channel hides it.
export const getChannel = ({ id, handle }, force = false) => {
  const h = (handle || '').replace(/^@/, '');
  if (!id && !h) return Promise.resolve(null);
  return get('channels', { part: 'statistics', ...(id ? { id } : { forHandle: `@${h}` }) }, force).then((d) => {
    const s = d.items?.[0]?.statistics;
    if (!s) return null;
    return { id: d.items[0].id, subs: s.hiddenSubscriberCount ? null : Number(s.subscriberCount) || 0 };
  });
};

function shape(c, owner) {
  const s = c.snippet;
  return {
    id: c.id,
    name: s.authorDisplayName || '',
    icon: s.authorProfileImageUrl || '',
    channel: s.authorChannelUrl || '',
    channelId: s.authorChannelId?.value || '',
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

// The exact moment videos were published (ms), many at once: { videoId: ms }. One request for up to 50 ids.
export const getPublished = (ids) => get('videos', { part: 'snippet', id: ids.slice(0, 50).join(',') }).then((d) => Object.fromEntries(
  (d.items || []).map((i) => [i.id, Date.parse(i.snippet?.publishedAt)]).filter(([, ms]) => ms > 0),
));

// Video lengths in seconds, many at once: { videoId: seconds }. Used for videos whose length is missing from the archive.
const isoSeconds = (v) => { const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(v || ''); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
export const getDurations = (ids) => get('videos', { part: 'contentDetails', id: ids.slice(0, 50).join(',') }).then((d) => Object.fromEntries(
  (d.items || []).map((i) => [i.id, isoSeconds(i.contentDetails?.duration)]).filter(([, sec]) => sec > 0),
));

export const getViews = (ids) => get('videos', { part: 'statistics', id: ids.join(',') }).then((d) => Object.fromEntries((d.items || []).map((i) => [i.id, Number(i.statistics?.viewCount) || 0])));
