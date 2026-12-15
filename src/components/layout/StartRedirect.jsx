import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import useSettings from '../../hooks/useSettings';
import { ROUTES } from '../../config/routes';

const TARGET = { videos: ROUTES.videos, favorites: ROUTES.favorites, history: ROUTES.history };

// Opens the page chosen in Settings > Open the app on. Runs once per app launch, and only when the app opens on the home page.
export default function StartRedirect() {
  const { startPage } = useSettings();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    let done = false;
    try { done = sessionStorage.getItem('ua:started') === '1'; sessionStorage.setItem('ua:started', '1'); } catch { /* ignore */ }
    if (!done && pathname === '/' && TARGET[startPage]) navigate(TARGET[startPage], { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
