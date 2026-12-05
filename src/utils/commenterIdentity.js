import { ROUTES } from '../config/routes';

const norm = (s) => String(s || '').toLowerCase().replace(/^@/, '').replace(/[^\p{L}\p{N}]/gu, '').replace(/0/g, 'o');

// Who is this commenter in the archive? A creator (by channel id, handle or name) or a character (by name).
export function buildIdentity(archive) {
  const creators = Object.values(archive.index.creators || {});
  const byChannel = new Map(creators.filter((c) => c.channelId).map((c) => [c.channelId, c]));
  const byName = new Map();
  creators.forEach((c) => [c.handle, c.name, c.id].forEach((k) => { const n = norm(k); if (n && !byName.has(n)) byName.set(n, c); }));
  const chars = new Map();
  (archive.characters || Object.values(archive.index.characters || {})).forEach((ch) => { const n = norm(ch.name); if (n && !chars.has(n)) chars.set(n, ch); });
  return (c) => {
    const n = norm(c.name);
    const creator = byChannel.get(c.channelId) || byName.get(n);
    if (creator) return { kind: 'creator', creator, to: ROUTES.creator(creator.id) };
    const ch = chars.get(n);
    if (ch) return { kind: 'character', character: ch, to: ROUTES.character(ch.id) };
    return null;
  };
}

const cache = new WeakMap();
// Same as buildIdentity, built once per archive.
export const getIdentity = (archive) => { if (!cache.has(archive)) cache.set(archive, buildIdentity(archive)); return cache.get(archive); };
