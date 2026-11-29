import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PanelLeft } from 'lucide-react';
import SearchInput from '../common/SearchInput';
import useGlobalSearch from '../../hooks/useGlobalSearch';
import useT from '../../hooks/useT';
import { APP_CONFIG } from '../../app/AppConfig';
import useSettings from '../../hooks/useSettings';
import usePwa from '../../hooks/usePwa';

export default function Header({ sidebarOpen = true, onToggleSidebar }) {
  const t = useT();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const groups = useGlobalSearch(query);
  const { language, setLanguage } = useSettings();
  const { canInstall, installed, install } = usePwa();

  useEffect(() => { setOpen(false); setQuery(''); }, [location.pathname]);
  useEffect(() => {
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  // "/" or Ctrl/Cmd+K jumps to the search box; Esc closes the results.
  useEffect(() => {
    const onKey = (e) => {
      const el = e.target;
      const typing = !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
      const input = ref.current?.querySelector('input');
      if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k')) {
        if (!input) return;
        e.preventDefault(); input.focus(); input.select(); setOpen(true);
      } else if (e.key === 'Escape' && document.activeElement === input) { setOpen(false); input.blur(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="header">
      {onToggleSidebar && <button type="button" className="icon-btn sidebar-toggle sidebar-toggle-head" onClick={onToggleSidebar} aria-label={t(sidebarOpen ? 'Close sidebar' : 'Open sidebar')} title={`${t(sidebarOpen ? 'Close sidebar' : 'Open sidebar')} (Ctrl+B)`} aria-expanded={sidebarOpen}><PanelLeft size={20} aria-hidden="true" /></button>}
      <Link to="/" className="brand" aria-label={APP_CONFIG.name}><img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width="36" height="36" /><span className="brand-name">{APP_CONFIG.name}</span></Link>
      <div className="header-search" ref={ref}>
        <form style={{ display: 'contents' }} onSubmit={(e) => { e.preventDefault(); const first = groups[0]?.items[0]; if (first) navigate(first.to); }}>
        <SearchInput value={query} onChange={(v) => { setQuery(v); setOpen(true); }} placeholder={`${t('Search videos, arcs, wiki...')} ( / )`} label="Search the archive" onFocus={() => setOpen(true)} />
        {open && query.trim().length >= 2 && (
          <div className="search-results" role="region" aria-label={t('Search results')}>
            {groups.length === 0 && <p className="muted small" style={{ padding: 8 }}>{t('No results for')} "{query}".</p>}
            {groups.map((g) => (
              <div key={g.label} className="search-group">
                <h4>{g.label}</h4>
                {g.items.map((it) => <Link key={it.id} to={it.to} className="search-hit">{it.label}</Link>)}
              </div>
            ))}
          </div>
        )}
        </form>
      </div>
      {canInstall && !installed && <button type="button" className="lang-toggle install-chip" onClick={install} title={t('Install app')} aria-label={t('Install app')}>⤓</button>}
      <button type="button" className="lang-toggle" onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')} aria-label={t('Switch language')} title={t('Switch language')}>{language === 'ar' ? 'EN' : 'ع'}</button>
    </header>
  );
}
