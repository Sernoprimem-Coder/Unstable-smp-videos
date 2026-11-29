import { useEffect, useRef, useState } from 'react';

const prefersReduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Counts from 0 to `value` the first time it is visible.
export default function CountUp({ value, duration = 1000 }) {
  const target = Number(value) || 0;
  const ref = useRef(null);
  const [n, setN] = useState(() => (prefersReduced() ? target : 0));
  useEffect(() => {
    if (prefersReduced()) { setN(target); return undefined; }
    let raf = 0;
    let started = false;
    const run = () => {
      if (started) return;
      started = true;
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / duration);
        setN(Math.round(target * (1 - (1 - p) ** 3)));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { run(); return () => cancelAnimationFrame(raf); }
    const io = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { run(); io.disconnect(); } });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [target, duration]);
  return <span ref={ref} className="count-up">{n}</span>;
}
