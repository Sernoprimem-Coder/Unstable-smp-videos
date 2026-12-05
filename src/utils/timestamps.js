// Times such as 29:48 or 1:02:03 written in comments and descriptions, and the message that moves the player there.
export const TIME_TOKEN = String.raw`\d+(?::\d+)+`;
const TIME = /^(?:\d{1,2}:[0-5]\d|\d{1,3}):[0-5]\d$/;
export const SEEK_EVENT = 'ua:seek';

// Seconds, or null when the text is not a time (like 16:9).
export const timeToSeconds = (text) => (TIME.test(text) ? text.split(':').reduce((a, n) => a * 60 + Number(n), 0) : null);

// The start time inside a YouTube link: ?t=90, &t=90s or &t=1h2m3s. 0 when there is none.
export function urlSeconds(url) {
  const m = String(url).match(/[?&](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?/);
  return m ? (Number(m[1]) || 0) * 3600 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0) : 0;
}

export const seekVideo = (videoId, seconds) => window.dispatchEvent(new CustomEvent(SEEK_EVENT, { detail: { videoId, seconds } }));
