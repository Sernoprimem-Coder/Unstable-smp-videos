const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Returns { errors, warnings } for the raw archive data. Errors drop records, warnings only report.
export function validateArchive(raw) {
  const errors = [];
  const warnings = [];
  const creatorIds = new Set(raw.creators.map((c) => c.id));
  const arcIds = new Set(raw.arcs.map((a) => a.id));
  const seen = new Set();

  raw.videos.forEach((v, i) => {
    const label = `videos[${i}] ${v.id || '(no id)'}`;
    if (!v.id) errors.push(`${label}: missing id`);
    else if (seen.has(v.id)) errors.push(`${label}: duplicate id`);
    else seen.add(v.id);
    if (!v.title) warnings.push(`${label}: missing title`);
    if (!creatorIds.has(v.creatorId)) warnings.push(`${label}: unknown creatorId "${v.creatorId}"`);
    if (v.uploadDate && !DATE_RE.test(v.uploadDate)) warnings.push(`${label}: uploadDate should be YYYY-MM-DD`);
    (v.arcIds || []).forEach((a) => { if (!arcIds.has(a)) warnings.push(`${label}: unknown arcId "${a}"`); });
  });
  return { errors, warnings };
}
