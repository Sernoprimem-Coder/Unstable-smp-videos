// Browser-safe YouTube helpers. No API keys here: API calls happen in scripts/update-videos.py.
const ID_RE = /^[\w-]{11}$/;

export function extractVideoId(input) {
  if (!input) return null;
  if (ID_RE.test(input)) return input;
  try {
    const url = new URL(input);
    if (url.hostname === 'youtu.be') return url.pathname.slice(1, 12) || null;
    if (url.searchParams.get('v')) return url.searchParams.get('v');
    const m = url.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{11})/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}
export const getWatchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
export const getEmbedUrl = (id) => `https://www.youtube-nocookie.com/embed/${id}`;

// Official YouTube thumbnails, best to worst. Callers fall through the list on failure.
export function thumbnailUrls(id) {
  return ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault'].map((n) => `https://i.ytimg.com/vi/${id}/${n}.jpg`);
}

export function parseIsoDuration(iso) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso || '');
  if (!m) return 0;
  return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
}

let apiPromise;
export function loadIframeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => { apiPromise = null; reject(new Error('YouTube player failed to load')); };
    document.head.appendChild(s);
  });
  return apiPromise;
}
