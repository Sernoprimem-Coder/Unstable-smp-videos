import { useState } from 'react';
import { FALLBACK_THUMBNAIL, getThumbnailCandidates } from '../../services/imageService';

// Tries official YouTube thumbnails best-to-worst, then the local fallback.
// YouTube serves a 120px gray placeholder (HTTP 200) when a size does not exist, so width is checked on load.
export default function Thumbnail({ video, alt = '', loading = 'lazy' }) {
  const candidates = getThumbnailCandidates(video);
  const [i, setI] = useState(0);
  const src = i < candidates.length ? candidates[i] : FALLBACK_THUMBNAIL;
  return (
    <img
      src={src} alt={alt} loading={loading} decoding="async"
      onError={() => setI((n) => Math.min(n + 1, candidates.length))}
      onLoad={(e) => { if (i < candidates.length && e.currentTarget.naturalWidth <= 120) setI((n) => Math.min(n + 1, candidates.length)); }}
    />
  );
}
