import { APP_CONFIG } from '../app/AppConfig';

const KEY = 'ua:gh:commits';
const TTL = 10 * 60 * 1000;

// Public, unauthenticated, read-only. No tokens are ever used in the browser.
export async function fetchRecentCommits(limit = 20) {
  try {
    const hit = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (hit && Date.now() - hit.at < TTL) return hit.items;
  } catch { /* ignore */ }
  const { owner, name } = APP_CONFIG.repo;
  const res = await fetch(`https://api.github.com/repos/${owner}/${name}/commits?per_page=${limit}`, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error(res.status === 403 ? 'GitHub rate limit reached. Try again later.' : `GitHub request failed (${res.status})`);
  const data = await res.json();
  const items = data.map((c) => ({
    sha: c.sha, url: c.html_url, message: (c.commit.message || '').split('\n')[0],
    date: c.commit.author?.date, author: c.commit.author?.name || c.author?.login || 'unknown',
  }));
  try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), items })); } catch { /* ignore */ }
  return items;
}
