import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { NAV_ITEMS } from '../../config/navigation';
import useT from '../../hooks/useT';

const EDITABLE = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';
const HOLD_MS = 550;

// Replaces the browser's right-click / long-press menu with the app's own tab list (icon + name).
// Text fields keep the native menu (copy/paste), and Shift + right-click still opens the browser's.
export default function ContextMenu() {
  const t = useT();
  const { pathname } = useLocation();
  const [pos, setPos] = useState(null);
  const ref = useRef(null);
  const openedAt = useRef(0);
  const close = useCallback(() => setPos(null), []);
  const openAt = useCallback((x, y) => { openedAt.current = Date.now(); setPos({ x, y }); }, []);

  useEffect(() => { close(); }, [pathname, close]);

  // Open: right-click, or press and hold (iOS has no contextmenu event, so the hold is timed by hand).
  useEffect(() => {
    let timer = 0; let start = null; let heldOpen = false;
    const cancel = () => { clearTimeout(timer); start = null; };
    const onContext = (e) => {
      if (e.shiftKey || (e.target.closest && e.target.closest(EDITABLE))) return;
      e.preventDefault();
      openAt(e.clientX, e.clientY);
    };
    const onTouchStart = (e) => {
      cancel(); heldOpen = false;
      if (e.touches.length !== 1 || (e.target.closest && e.target.closest(EDITABLE))) return;
      const p = e.touches[0]; start = { x: p.clientX, y: p.clientY };
      const { x, y } = start;
      timer = setTimeout(() => { heldOpen = true; openAt(x, y); }, HOLD_MS);
    };
    const onTouchMove = (e) => {
      if (!start) return;
      const p = e.touches[0];
      if (Math.hypot(p.clientX - start.x, p.clientY - start.y) > 10) cancel();
    };
    const onTouchEnd = () => { cancel(); if (heldOpen) { openedAt.current = Date.now(); heldOpen = false; } };
    // The lift after a long press must not click whatever is under the finger.
    const onClickCapture = (e) => { if (Date.now() - openedAt.current < 350) { e.preventDefault(); e.stopPropagation(); } };
    document.addEventListener('contextmenu', onContext);
    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('touchend', onTouchEnd);
    document.addEventListener('touchcancel', onTouchEnd);
    document.addEventListener('click', onClickCapture, true);
    return () => {
      cancel();
      document.removeEventListener('contextmenu', onContext);
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
      document.removeEventListener('touchcancel', onTouchEnd);
      document.removeEventListener('click', onClickCapture, true);
    };
  }, [openAt]);

  // Close: outside tap, Esc, scroll, resize, tab change.
  useEffect(() => {
    if (!pos) return undefined;
    const onDown = (e) => { if (!ref.current || !ref.current.contains(e.target)) close(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const onScroll = (e) => { if (!ref.current || !ref.current.contains(e.target)) close(); };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', close);
    window.addEventListener('blur', close);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('blur', close);
    };
  }, [pos, close]);

  // Keep the panel fully on screen.
  useLayoutEffect(() => {
    if (!pos || !ref.current) return;
    const r = ref.current.getBoundingClientRect(); const m = 8;
    ref.current.style.left = `${Math.max(m, Math.min(pos.x, window.innerWidth - r.width - m))}px`;
    ref.current.style.top = `${Math.max(m, Math.min(pos.y, window.innerHeight - r.height - m))}px`;
  }, [pos]);
  useEffect(() => { if (pos && ref.current) { const first = ref.current.querySelector('a'); if (first) first.focus({ preventScroll: true }); } }, [pos]);

  if (!pos) return null;
  const onKeyDown = (e) => {
    const items = [...ref.current.querySelectorAll('a')]; const i = items.indexOf(document.activeElement);
    let n = -1;
    if (e.key === 'ArrowDown') n = (i + 1) % items.length;
    else if (e.key === 'ArrowUp') n = (i - 1 + items.length) % items.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = items.length - 1;
    if (n >= 0) { e.preventDefault(); items[n].focus(); }
  };
  return (
    <div ref={ref} className="ctx-menu" role="menu" aria-label={t('Go to')} style={{ left: pos.x, top: pos.y }} onKeyDown={onKeyDown}>
      <div className="ctx-title">{t('Go to')}</div>
      {NAV_ITEMS.map((it) => {
        const Icon = it.icon;
        const active = it.end ? pathname === it.to : pathname.startsWith(it.to);
        return (
          <Link key={it.key} to={it.to} role="menuitem" className={`ctx-item${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined} onClick={close}>
            <Icon size={18} aria-hidden="true" /><span>{t(it.label)}</span>
          </Link>
        );
      })}
    </div>
  );
}
