// Accepts "H:MM:SS", "MM:SS" or a number of seconds. Returns seconds (0 if unknown).
export function parseDuration(value) {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  const parts = String(value).split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return parts.reduce((total, p) => total * 60 + p, 0);
}
export function formatDuration(value) {
  const total = Math.round(parseDuration(value));
  if (!total) return '';
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
