import raw from '../data/characterStatus.json';
import { getVideosForCharacter } from '../services/archiveService';

export const STATUS_LABEL = { alive: 'Alive', dead: 'Dead', unknown: 'Whereabouts unknown', reformed: 'Reformed', immortal: 'Immortal' };
export const isImmortal = (characterId) => !!raw[characterId]?.immortal;
export const getStatus = (characterId) => raw[characterId] || null;
const epNum = (v) => (v.legacyId ? parseInt(v.legacyId.slice(1), 10) : 0);
export function lastSeenVideo(archive, characterId) {
  const list = getVideosForCharacter(archive, characterId).filter((v) => v.legacyId);
  return list.sort((a, b) => epNum(b) - epNum(a))[0] || null;
}
export const videosByLegacy = (archive, ids = []) => ids.map((e) => archive.videos.find((v) => v.legacyId === e)).filter(Boolean);
