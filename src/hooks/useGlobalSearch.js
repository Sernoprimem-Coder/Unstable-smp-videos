import { useMemo } from 'react';
import useArchive from './useArchive';
import { rankBy, normalizeSearch } from '../utils/normalizeSearch';
import { creatorName } from '../services/archiveService';
import { ROUTES } from '../config/routes';
import useMoments from './useMoments';
import mechanics from '../data/mechanics.json';

export default function useGlobalSearch(query, perGroup = 5) {
  const archive = useArchive();
  const moments = useMoments();
  return useMemo(() => {
    if (normalizeSearch(query).length < 2) return [];
    const take = (list) => list.slice(0, perGroup);
    const ep = normalizeSearch(query).match(/^e0*(\d{1,3})$/);
    const epVideo = ep ? archive.videos.find((v) => v.legacyId === `E${ep[1].padStart(3, '0')}`) : null;
    // Each group is ranked by match quality; groups with the best match come first (the episode jump is always first).
    const group = (label, list, fields, toItem) => {
      const ranked = rankBy(list, fields, query);
      return { label, score: ranked[0]?.s || 0, items: take(ranked).map((x) => toItem(x.item)) };
    };
    const groups = [
      { label: 'Episode', score: 1e6, items: epVideo ? [{ id: epVideo.id, label: `${epVideo.legacyId} · ${epVideo.title}`, to: ROUTES.video(epVideo.id) }] : [] },
      group('Videos', archive.videos, (v) => [v.title, creatorName(archive, v.creatorId), ...(v.tags || [])], (v) => ({ id: v.id, label: v.title, to: ROUTES.video(v.id) })),
      group('Story arcs', archive.arcs, (a) => [a.title, a.description], (a) => ({ id: a.id, label: a.title, to: ROUTES.arc(a.id) })),
      group('Moments', moments, (m) => [m.title, m.short], (m) => ({ id: m.id, label: m.short, to: ROUTES.moment(m.id) })),
      group('Mechanics', mechanics, (m) => [m.name, m.summary], (m) => ({ id: m.id, label: m.name, to: ROUTES.mechanics })),
      group('Characters', archive.characters, (c) => [c.name, c.description], (c) => ({ id: c.id, label: c.name, to: ROUTES.character(c.id) })),
      group('Wiki', archive.wiki, (w) => [w.title, w.summary], (w) => ({ id: w.id, label: w.title, to: ROUTES.wikiArticle(w.id) })),
      group('Places', archive.locations || [], (l) => [l.name, l.description, ...(l.landmarks || [])], (l) => ({ id: l.id, label: l.name, to: ROUTES.map(l.mapId) })),
      group('Creators', archive.creators, (c) => [c.name], (c) => ({ id: c.id, label: c.name, to: ROUTES.creator(c.id) })),
    ];
    // stable sort: equal scores keep the order above
    groups.sort((a, b) => b.score - a.score);
    return groups.filter((g) => g.items.length);
  }, [archive, moments, query, perGroup]);
}
