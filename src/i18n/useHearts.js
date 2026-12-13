import { useEffect, useState } from 'react';
import { APP_CONFIG } from '../app/AppConfig';

// Comments the video's creator liked (the little red heart on YouTube). The YouTube comments API does not say which comments got a
// heart, so a GitHub Action (scripts/fetch-hearts.py, every 30 minutes) saves them to public/hearted.json: { videoId: [commentId, ...] }.
// Read straight from the repo (fresh within minutes, no redeploy); the copy shipped with the site is the fallback.
const RAW = `https://raw.githubusercontent.com/${APP_CONFIG.repo.owner}/${APP_CONFIG.repo.name}/main/public/hearted.json`;
const LOCAL = `${import.meta.env.BASE_URL}hearted.json`;
const TTL = 5 * 60 * 1000;
let cache = null;

function load() {
  if (cache && Date.now() - cache.at < TTL) return cache.promise;
  const get = (url) => fetch(url, { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error('hearts'); return r.json(); });
  const promise = get(RAW).catch(() => get(LOCAL)).catch(() => ({}));
  cache = { at: Date.now(), promise };
  return promise;
}

const NONE = new Set();
export default function useHearts(videoId) {
  const [ids, setIds] = useState(NONE);
  useEffect(() => {
    let alive = true;
    setIds(NONE);
    load().then((all) => { if (alive) setIds(new Set(all?.[videoId] || [])); });
    return () => { alive = false; };
  }, [videoId]);
  return ids;
}
