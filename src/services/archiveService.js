import videosRaw from '../data/videos.json';
import creatorsRaw from '../data/creators.json';
import arcsRaw from '../data/arcs.json';
import charactersRaw from '../data/characters.json';
import eventsRaw from '../data/events.json';
import locationsRaw from '../data/locations.json';
import mapsRaw from '../data/maps.json';
import wikiRaw from '../data/wiki.json';
import summariesRaw from '../data/summaries.json';
import updatesRaw from '../data/updates.json';
import { validateArchive } from '../utils/validateData';
import { CREATOR_ORDER } from '../config/creators';

const indexBy = (list) => Object.fromEntries(list.map((x) => [x.id, x]));

// An arc's date range always covers every video filed under it, so a new upload extends the range
// automatically (the dates stored in arcs.json are only the minimum span).
function withArcDates(arcs, videos) {
  const range = {};
  videos.forEach((v) => {
    if (!v.uploadDate) return;
    (v.arcIds || []).forEach((id) => {
      const r = range[id] || (range[id] = { min: v.uploadDate, max: v.uploadDate });
      if (v.uploadDate < r.min) r.min = v.uploadDate;
      if (v.uploadDate > r.max) r.max = v.uploadDate;
    });
  });
  return arcs.map((a) => {
    const r = range[a.id];
    if (!r) return a;
    const startDate = !a.startDate || r.min < a.startDate ? r.min : a.startDate;
    const endDate = !a.endDate || r.max > a.endDate ? r.max : a.endDate;
    return { ...a, startDate, endDate };
  });
}

export const BASE_DATA = {
  videos: videosRaw, creators: creatorsRaw, arcs: arcsRaw, characters: charactersRaw, events: eventsRaw,
  locations: locationsRaw, maps: mapsRaw, wiki: wikiRaw, summaries: summariesRaw, updates: updatesRaw,
};

// The owner's changes (services/adminService.js) on top of one data file: records removed, edited (merged over the original) or added.
export function applyCollection(base, c) {
  if (!c) return base;
  const removed = new Set(c.removed || []);
  const edited = c.edited || {};
  const patch = (v) => (edited[v.id] ? { ...v, ...edited[v.id] } : v);
  const kept = base.filter((v) => !removed.has(v.id)).map(patch);
  const have = new Set(kept.map((v) => v.id));
  const extra = (c.added || []).filter((v) => v && v.id && !removed.has(v.id) && !have.has(v.id)).map(patch);
  return [...kept, ...extra];
}

export function buildArchive(overrides = null, live = null) {
  const colOf = (name) => overrides?.c?.[name] || (name === 'videos' && overrides?.added ? overrides : null);   // old, videos-only shape
  const base = live ? { ...BASE_DATA, ...live } : BASE_DATA;   // live = the newest copies read from the repo (services/liveData.js)
  const raw = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, applyCollection(v, colOf(k))]));

  Object.entries(raw).forEach(([k, v]) => { if (!Array.isArray(v)) throw new Error(`src/data/${k}.json must be an array`); });

  const { errors, warnings } = validateArchive(raw);
  const seen = new Set();
  const videos = raw.videos
    .filter((v) => v.id && !seen.has(v.id) && seen.add(v.id))
    .sort((a, b) => String(b.uploadDate).localeCompare(String(a.uploadDate)));

  const arcs = withArcDates(raw.arcs, videos);

  const creators = [...raw.creators].sort((a, b) => {
    const ai = CREATOR_ORDER.indexOf(a.id); const bi = CREATOR_ORDER.indexOf(b.id);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
  });
  const updates = [...raw.updates].sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const index = {
    videos: indexBy(videos), creators: indexBy(creators), arcs: indexBy(arcs), characters: indexBy(raw.characters),
    events: indexBy(raw.events), locations: indexBy(raw.locations), maps: indexBy(raw.maps), wiki: indexBy(raw.wiki),
    summaries: indexBy(raw.summaries),
  };
  const stats = {
    videos: videos.length, creators: creators.length, arcs: raw.arcs.length, characters: raw.characters.length,
    wiki: raw.wiki.length, maps: raw.maps.length, events: raw.events.length,
    latestUpload: videos[0]?.uploadDate || null,
  };
  const site = { arcStyle: ['grid','cover','side'].includes(overrides?.site?.arcStyle) ? overrides.site.arcStyle : 'grid' };
  return { ...raw, videos, arcs, creators, updates, index, stats, warnings, errors, site };
}

export const creatorName = (archive, id) => archive.index.creators[id]?.name || id;

export function getVideosForArc(archive, arcId) {
  return archive.videos.filter((v) => (v.arcIds || []).includes(arcId)).sort((a, b) => String(a.uploadDate).localeCompare(String(b.uploadDate)));
}
export function getVideosForCreator(archive, creatorId) {
  return archive.videos.filter((v) => v.creatorId === creatorId);
}
// Videos where a summary lists the character / location.
export function getVideosForCharacter(archive, characterId) {
  const ch = archive.index.characters[characterId];
  const ids = new Set(archive.summaries.filter((s) => (s.characterIds || []).includes(characterId)).map((s) => s.videoId));
  const needle = ch ? ch.name.toLowerCase() : '';
  return archive.videos.filter((v) => ids.has(v.id) || (needle.length > 2 && (`${v.title} ${(v.tags || []).join(' ')}`).toLowerCase().includes(needle)));
}
export function getVideosForLocation(archive, locationId) {
  const ids = new Set(archive.summaries.filter((s) => (s.locationIds || []).includes(locationId)).map((s) => s.videoId));
  return archive.videos.filter((v) => ids.has(v.id));
}
export function getCreatorStats(archive, creatorId) {
  const vids = getVideosForCreator(archive, creatorId);
  const arcIds = [...new Set(vids.flatMap((v) => v.arcIds || []))];
  return { videoCount: vids.length, arcIds, latest: vids[0] || null, first: vids[vids.length - 1] || null };
}
