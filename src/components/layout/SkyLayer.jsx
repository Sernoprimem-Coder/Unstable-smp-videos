import { useMemo } from 'react';
import useSettings from '../../hooks/useSettings';
import { SKIES } from '../../context/SettingsContext';

// Deterministic pseudo-random so the stars never jump between renders.
const rand = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// Static starfield + soft nebula glows behind the whole app. Pure CSS gradients: no canvas, no animation.
export default function SkyLayer() {
  const { sky } = useSettings();
  const preset = SKIES[sky];
  const style = useMemo(() => {
    if (!preset || !preset.bg) return null;
    const r = rand(7 + sky.length * 31);
    const stars = Array.from({ length: 46 }, () => {
      const c = preset.stars[Math.floor(r() * preset.stars.length)];
      const px = r() < 0.2 ? 2 : 1;
      return `radial-gradient(${px}px ${px}px at ${(r() * 100).toFixed(1)}% ${(r() * 100).toFixed(1)}%, ${c} 50%, transparent 100%)`;
    });
    const nebulae = preset.neb.map((n, i) => `radial-gradient(ellipse 38% 28% at ${[18, 78, 52][i]}% ${[22, 40, 82][i]}%, rgba(${n}, 0.16), transparent 70%)`);
    return { backgroundImage: [...stars, ...nebulae, 'linear-gradient(180deg, var(--sky-top), var(--sky-mid) 55%, var(--sky-bottom))'].join(', ') };
  }, [preset, sky]);
  if (!style) return null;
  return <div className="sky-layer" style={style} aria-hidden="true" />;
}
