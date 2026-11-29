import videos from '../data/videos.json';
import { APP_CONFIG } from '../app/AppConfig';

const FLAG = 'ua:legacy-migrated-v1';
const OLD = { favourites: 'unstable-archive-favourites-v1', watched: 'unstable-archive-watched-v3' };

const readArray = (key) => {
  try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};

// The previous single-file site stored favourites/watched under episode ids (E001, YT-xxxx).
// Same origin, so its data is still here. Copy it into the new format once, before React reads storage.
export function migrateLegacyStorage() {
  try {
    if (localStorage.getItem(FLAG)) return;
    const toVideoId = Object.fromEntries(videos.filter((v) => v.legacyId).map((v) => [v.legacyId, v.id]));
    const map = (ids) => ids.map((id) => toVideoId[id] || (videos.some((v) => v.id === id) ? id : null)).filter(Boolean);

    const favs = map(readArray(OLD.favourites));
    const watched = map(readArray(OLD.watched));
    const k = APP_CONFIG.storageKeys;
    if (favs.length && !localStorage.getItem(k.favorites)) localStorage.setItem(k.favorites, JSON.stringify([...new Set(favs)]));
    if (watched.length && !localStorage.getItem(k.history)) {
      const at = new Date().toISOString();
      localStorage.setItem(k.history, JSON.stringify(Object.fromEntries(watched.map((id) => [id, { watched: true, progress: 0, updatedAt: at }]))));
    }
    localStorage.setItem(FLAG, '1');
  } catch { /* storage blocked: nothing to migrate */ }
}
