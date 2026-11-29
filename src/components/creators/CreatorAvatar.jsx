import { useState } from 'react';

// Channel picture. Order: creator.avatar (set in creators.json) -> the channel's YouTube picture via unavatar.io -> first letter.
export const avatarSources = (creator) => {
  const handle = (creator.handle || '').replace(/^@/, '');
  return [creator.avatar && (/^(https?:|data:|\/)/.test(creator.avatar) ? creator.avatar : `${import.meta.env.BASE_URL}${creator.avatar}`), handle && `https://unavatar.io/youtube/${encodeURIComponent(handle)}?fallback=false`].filter(Boolean);
};

export default function CreatorAvatar({ creator, size = 56, className = '' }) {
  const sources = avatarSources(creator);
  const [i, setI] = useState(0);
  const src = sources[i];
  return (
    <span className={`avatar ${className}`.trim()} style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">
      {src ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setI((n) => n + 1)} /> : creator.name[0]}
    </span>
  );
}
