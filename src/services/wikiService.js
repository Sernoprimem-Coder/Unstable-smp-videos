import { APP_CONFIG } from '../app/AppConfig';
import { matchesQuery } from '../utils/normalizeSearch';

export function getWikiCategories(articles) {
  return [...new Set(articles.map((a) => a.category).filter(Boolean))].sort();
}
export function searchLocalWiki(articles, query, category = 'all') {
  return articles.filter((a) => (category === 'all' || a.category === category) && matchesQuery([a.title, a.summary, a.category], query));
}

const TTL = 24 * 3600 * 1000;
// Live lookup against a configured MediaWiki API. Cached in localStorage for 24h.
export async function fetchWikiSummary(article) {
  const api = APP_CONFIG.wiki.apiUrl;
  if (!api || !article.pageTitle) return article.cache || null;
  const key = `ua:wiki:${article.id}`;
  try {
    const hit = JSON.parse(localStorage.getItem(key) || 'null');
    if (hit && Date.now() - hit.fetchedAt < TTL) return hit;
  } catch { /* ignore */ }
  const params = new URLSearchParams({
    action: 'query', format: 'json', origin: '*', titles: article.pageTitle, redirects: '1',
    prop: 'extracts|pageimages|info', exintro: '1', explaintext: '1', piprop: 'thumbnail', pithumbsize: '600', inprop: 'url',
  });
  const res = await fetch(`${api}?${params}`);
  if (!res.ok) throw new Error(`Wiki request failed (${res.status})`);
  const data = await res.json();
  const page = Object.values(data.query?.pages || {})[0];
  if (!page || page.missing !== undefined) throw new Error('Wiki page not found');
  const result = { extract: page.extract || '', image: page.thumbnail?.source || '', url: page.canonicalurl || page.fullurl || '', lastUpdated: page.touched || '', fetchedAt: Date.now() };
  try { localStorage.setItem(key, JSON.stringify(result)); } catch { /* ignore */ }
  return result;
}
