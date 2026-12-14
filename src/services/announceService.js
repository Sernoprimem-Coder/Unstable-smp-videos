// One announcement, stored in Firestore at archive/announcement (public to read, only the owner can write).
import { APP_CONFIG } from '../app/AppConfig';

const CFG = APP_CONFIG.push?.firebase || {};
const url = () => `https://firestore.googleapis.com/v1/projects/${CFG.projectId}/databases/(default)/documents/archive/announcement`;

export async function loadAnnouncement() {
  try {
    const res = await fetch(url(), { cache: 'no-store' });
    return res.ok ? JSON.parse((await res.json()).fields.data.stringValue) : null;
  } catch { return null; }
}

export async function saveAnnouncement(a, idToken) {
  const res = await fetch(url(), {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ fields: { data: { stringValue: JSON.stringify(a) } } }),
  });
  if (!res.ok) throw new Error(`Could not publish (${res.status}).`);
}
