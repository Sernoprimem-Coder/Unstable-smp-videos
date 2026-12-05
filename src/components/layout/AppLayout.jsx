import { useCallback, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileNavigation from './MobileNavigation';
import Footer from './Footer';
import BackToTop from './BackToTop';
import PwaBanners from '../pwa/PwaBanners';
import SkyLayer from './SkyLayer';
import NewVideoBanner from './NewVideoBanner';
import MiniPlayer from '../videos/MiniPlayer';
import ContextMenu from './ContextMenu';
import useSettings from '../../hooks/useSettings';
import useLocalStorage from '../../hooks/useLocalStorage';
import { APP_CONFIG } from '../../app/AppConfig';
import useNewVideoNotifications from '../../hooks/useNewVideoNotifications';
import useArchive from '../../hooks/useArchive';
import { loadSeen } from '../../utils/newVideos';

const isTyping = (el) => !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

export default function AppLayout({ children }) {
  const { pathname } = useLocation();
  const { language } = useSettings();
  useNewVideoNotifications(); // keeps checking for new uploads while the app is open (when notifications are on)
  const { videos } = useArchive();
  useEffect(() => { loadSeen(videos); }, [videos]); // remembers what is new for the creator and arc badges
  // Desktop sidebar can be closed and reopened (remembered on this device). Phones use the bottom bar instead.
  const [sidebarOpen, setSidebarOpen] = useLocalStorage(APP_CONFIG.storageKeys.sidebarOpen, true);
  const toggleSidebar = useCallback(() => setSidebarOpen((open) => !open), [setSidebarOpen]);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'b') return;
      if (isTyping(e.target) || !window.matchMedia('(min-width: 768px)').matches) return;
      e.preventDefault();
      toggleSidebar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleSidebar]);
  return (
    <div className={`app-shell${sidebarOpen ? '' : ' sidebar-closed'}`} key={language}>
      <SkyLayer />
      <Sidebar open={sidebarOpen} onToggle={toggleSidebar} />
      <div className="app-body">
        <Header sidebarOpen={sidebarOpen} onToggleSidebar={toggleSidebar} />
        <PwaBanners />
        <NewVideoBanner />
        <main className="main" id="main"><div className="page-enter" key={pathname}>{children}</div></main>
        <Footer />
      </div>
      <MobileNavigation />
      <BackToTop />
      <MiniPlayer />
      <ContextMenu />
    </div>
  );
}
