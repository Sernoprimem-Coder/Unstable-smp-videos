import { NavLink } from 'react-router-dom';
import { PanelLeft } from 'lucide-react';
import { NAV_ITEMS } from '../../config/navigation';
import { APP_CONFIG } from '../../app/AppConfig';
import InstallButton from '../pwa/InstallButton';

import useT from '../../hooks/useT';

export default function Sidebar({ open = true, onToggle }) {
  const t = useT();
  return (
    <aside className="sidebar" aria-label="Primary">
      <div className="sidebar-top">
        <NavLink to="/" className="sidebar-brand" aria-label={APP_CONFIG.name}>
          <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width="32" height="32" />
          <span className="nav-text">{APP_CONFIG.name}</span>
        </NavLink>
        {onToggle && <button type="button" className="icon-btn sidebar-toggle sidebar-toggle-in" onClick={onToggle} aria-label={t('Close sidebar')} title={`${t('Close sidebar')} (Ctrl+B)`} aria-expanded={open}><PanelLeft size={20} aria-hidden="true" /></button>}
      </div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ key, label, to, icon: Icon, end }) => (
          <NavLink key={key} to={to} end={end} title={t(label)} aria-label={t(label)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Icon size={20} aria-hidden="true" /><span className="nav-text">{t(label)}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-foot"><InstallButton className="install-wide" /></div>
    </aside>
  );
}
