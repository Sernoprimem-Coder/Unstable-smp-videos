export async function analyzeArchiveVideo({ videoId, title, description, arcs, characters }) {
  const response = await fetch('/.netlify/functions/analyze-video', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ videoId, title, description, arcs, characters }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Archive AI could not analyze this video.');
  if (!data.summary) throw new Error('Archive AI returned an empty summary.');
  return data;
}
