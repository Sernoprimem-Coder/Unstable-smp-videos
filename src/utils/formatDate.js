const loc = () => (typeof document !== 'undefined' && document.documentElement.lang === 'ar' ? 'ar' : 'en-GB');
export function formatDate(iso) {
  if (!iso) return (typeof document !== 'undefined' && document.documentElement.lang === 'ar' ? 'تاريخ غير معروف' : 'Unknown date');
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
export function formatDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(loc(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export function daysBetween(a, b) {
  return Math.abs((new Date(a) - new Date(b)) / 86400000);
}
