// "3 hours ago" in the app language, from the exact moment a video was published.
const UNITS = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
export function relativeTime(ms, language, now = Date.now()) {
  const s = (ms - now) / 1000;
  const [unit, size] = UNITS.find(([, n]) => Math.abs(s) >= n) || ['second', 1];
  return new Intl.RelativeTimeFormat(language === 'ar' ? 'ar' : 'en', { numeric: 'auto' }).format(Math.round(s / size) || 0, Math.abs(s) < 60 ? 'second' : unit);
}
export const HOUR = 3600 * 1000;
