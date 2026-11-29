import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import useT from '../../hooks/useT';

// Custom listbox replacing native <select>.
export default function Dropdown({ label, value, options, onChange }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const current = options.find((o) => o.value === value);
  return (
    <div className="dropdown" ref={ref}>
      <button type="button" className="dropdown-trigger" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="dropdown-label">{t(label)}</span>
        <span className="dropdown-value">{t(current?.label ?? 'Any')}</span>
        <ChevronDown size={16} className={open ? 'rot' : ''} aria-hidden="true" />
      </button>
      {open && (
        <ul className="dropdown-menu" role="listbox" aria-label={t(label)}>
          {options.map((o) => (
            <li key={o.value}>
              <button type="button" role="option" aria-selected={o.value === value} className="dropdown-option" onClick={() => { onChange(o.value); setOpen(false); }}>
                {t(o.label)}{o.value === value && <Check size={14} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
