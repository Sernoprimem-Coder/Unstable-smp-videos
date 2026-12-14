import { useEffect, useState } from 'react';
import { getViews } from '../services/commentsService';

// Views for many videos, 50 per request, remembered on this device and refreshed after 10 minutes.
const KEY = 'ua:views';
let store = {};
try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* no storage */ }
const listeners = new Set();
const queue = new Set();
const asked = {};
let timer = null;
function flush() {
  const ids = [...queue].slice(0, 50);
  ids.forEach((id) => queue.delete(id));
  timer = queue.size ? setTimeout(flush, 50) : null;
  getViews(ids).then((found) => {
    store = { ...store, ...found };
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* full */ }
    listeners.forEach((l) => l(store));
  }).catch(() => {});
}
export default function useViews(ids) {
  const [views, setViews] = useState(store);
  const key = ids.join(',');
  useEffect(() => {
    listeners.add(setViews);
    setViews(store);
    ids.forEach((id) => { if (!asked[id] || Date.now() - asked[id] > 6e5) { asked[id] = Date.now(); queue.add(id); } });
    if (queue.size && !timer) timer = setTimeout(flush, 50);
    return () => { listeners.delete(setViews); };
  }, [key]);
  return views;
}
export const shortNum = (n) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
