import { useEffect, useRef, useState } from 'react';

// Fades/slides its content in the first time it scrolls into view. Grids inside get a staggered pop (see animations.css).
export default function Reveal({ as: Tag = 'div', className = '', delay = 0, children }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (shown) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setShown(true); io.disconnect(); }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);
  return (
    <Tag ref={ref} className={`reveal${shown ? ' is-in' : ''} ${className}`.trim()} style={delay ? { '--reveal-delay': `${delay}ms` } : undefined}>
      {children}
    </Tag>
  );
}
