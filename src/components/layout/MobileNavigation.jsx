import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import { NAV_ITEMS } from '../../config/navigation';
import Modal from '../common/Modal';
import InstallButton from '../pwa/InstallButton';

import useT from '../../hooks/useT';

export default function MobileNavigation() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const main = NAV_ITEMS.filter((n) => n.mobile);
  const more = NAV_ITEMS.filter((n) => !n.mobile);
  return (
    <>
      <nav className="mobile-nav" aria-label="Primary mobile">
        {main.map(({ key, label, to, icon: Icon, end }) => (
          <NavLink key={key} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}><Icon size={20} aria-hidden="true" />{t(label === 'Story arcs' ? 'Arcs' : label)}</NavLink>
        ))}
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"><MoreHorizontal size={20} aria-hidden="true" />{t('More')}</button>
      </nav>
      <Modal open={open} title="More" onClose={() => setOpen(false)}>
        <div className="more-links">
          {more.map(({ key, label, to, icon: Icon }) => (
            <NavLink key={key} to={to} className="nav-link" onClick={() => setOpen(false)}><Icon size={18} aria-hidden="true" />{t(label)}</NavLink>
          ))}
        </div>
        <div style={{ marginTop: 12 }}><InstallButton variant="primary" className="install-wide" /></div>
      </Modal>
    </>
  );
}
