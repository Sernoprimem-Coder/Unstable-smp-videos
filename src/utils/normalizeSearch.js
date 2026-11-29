export function normalizeSearch(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

// Within one edit (insert, delete, change, or swap of neighbours)?
function ed1(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (i >= a.length || i >= b.length) return true;
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

// "wembu" ~ wemmbu, "parot" ~ parrot: the term is one edit from the start of a word. Needs 4+ letters so short terms stay exact.
function typo(term, word) {
  if (term.length < 4) return false;
  for (let n = term.length - 1; n <= term.length + 1; n++) {
    if (n >= 3 && n <= word.length && ed1(term, word.slice(0, n))) return true;
  }
  return false;
}

const WORDS = /[^\p{L}\p{N}]+/u;

// How well one term matches one field text: 0 = no match, higher = better.
function termScore(term, text, words) {
  if (text === term) return 100;
  if (text.startsWith(term)) return 85;
  if (words.some((w) => w === term)) return 80;
  if (words.some((w) => w.startsWith(term))) return 70;
  if (text.includes(term)) return 50;
  if (words.some((w) => typo(term, w))) return 25;
  return 0;
}

// Score a query against fields (the first field counts most). Every term must match somewhere; 0 = no match.
export function searchScore(fields, query) {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return 1;
  const list = (Array.isArray(fields) ? fields : [fields]).map((f) => {
    const text = normalizeSearch(Array.isArray(f) ? f.join(' ') : f);
    return { text, words: text.split(WORDS).filter(Boolean) };
  });
  let total = 0;
  for (const term of terms) {
    let best = 0;
    list.forEach((f, i) => {
      const s = termScore(term, f.text, f.words) * (i === 0 ? 1.5 : 1);
      if (s > best) best = s;
    });
    if (!best) return 0;
    total += best;
  }
  return total / terms.length;
}

export function matchesQuery(haystack, query) {
  return searchScore(haystack, query) > 0;
}

// Keep the matches and put the best ones first (ties keep their original order).
export function rankBy(list, getFields, query) {
  return list
    .map((item, i) => ({ item, i, s: searchScore(getFields(item), query) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i);
}
