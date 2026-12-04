import { useEffect, useState } from 'react';
import './RollingNumber.css';

// Odometer-style number: every digit is a 0-9 strip that slides to its value (starts at 0, then rolls on each update).
export default function RollingNumber({ value, language = 'en' }) {
  const [rolled, setRolled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setRolled(true), 60);
    return () => clearTimeout(timer);
  }, []);

  const digits = Array.from({ length: 10 }, (_, i) => i.toLocaleString(language));
  const chars = [...value.toLocaleString(language)];

  return (
    <span className="roll" dir="ltr" aria-hidden="true">
      {chars.map((char, i) => {
        const key = chars.length - i; // counted from the right, so each place keeps its strip
        const digit = digits.indexOf(char);
        if (digit < 0) return <span key={key}>{char}</span>;
        return (
          <span key={key} className="roll-digit">
            <span className="roll-strip" style={{ transform: `translateY(${rolled ? -digit * 10 : 0}%)`, transitionDelay: `${Math.min(key, 8) * 35}ms` }}>
              {digits.map((d) => <span key={d}>{d}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}
