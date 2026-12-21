import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Skeleton from '../components/common/Skeleton';
import StartRedirect from '../components/layout/StartRedirect';
import HomePage from '../pages/HomePage';

const CollectionsPage = lazy(() => import('../pages/CollectionsPage'));
const VideosPage = lazy(() => import('../pages/VideosPage'));
const VideoPage = lazy(() => import('../pages/VideoPage'));
const CreatorsPage = lazy(() => import('../pages/CreatorsPage'));
const CreatorPage = lazy(() => import('../pages/CreatorPage'));
const StoryArcsPage = lazy(() => import('../pages/StoryArcsPage'));
const ArcPage = lazy(() => import('../pages/ArcPage'));
const WikiPage = lazy(() => import('../pages/WikiPage'));
const WikiArticlePage = lazy(() => import('../pages/WikiArticlePage'));
const CharactersPage = lazy(() => import('../pages/CharactersPage'));
const CharacterPage = lazy(() => import('../pages/CharacterPage'));
const TimelinePage = lazy(() => import('../pages/TimelinePage'));
const StorylinePage = lazy(() => import('../pages/StorylinePage'));
const MomentPage = lazy(() => import('../pages/MomentPage'));
const MechanicsPage = lazy(() => import('../pages/MechanicsPage'));
const MapsPage = lazy(() => import('../pages/MapsPage'));
const MapPage = lazy(() => import('../pages/MapPage'));
const FavoritesPage = lazy(() => import('../pages/FavoritesPage'));
const WatchHistoryPage = lazy(() => import('../pages/WatchHistoryPage'));
const StatsPage = lazy(() => import('../pages/StatsPage'));
const SettingsPage = lazy(() => import('../pages/SettingsPage'));
const AdminPage = lazy(() => import('../pages/AdminPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

export default function AppRoutes() {
  return (
    <>
    <StartRedirect />
    <Suspense fallback={<div className="page"><Skeleton height={40} width="40%" /><div style={{ marginTop: 16 }}><Skeleton height={220} /></div></div>}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/collections" element={<CollectionsPage />} />
        <Route path="/videos" element={<VideosPage />} />
        <Route path="/videos/:videoId" element={<VideoPage />} />
        <Route path="/creators" element={<CreatorsPage />} />
        <Route path="/creators/:creatorId" element={<CreatorPage />} />
        <Route path="/arcs" element={<StoryArcsPage />} />
        <Route path="/arcs/:arcId" element={<ArcPage />} />
        <Route path="/wiki" element={<WikiPage />} />
        <Route path="/wiki/:articleId" element={<WikiArticlePage />} />
        <Route path="/characters" element={<CharactersPage />} />
        <Route path="/characters/:characterId" element={<CharacterPage />} />
        <Route path="/timeline" element={<TimelinePage />} />
        <Route path="/storyline" element={<StorylinePage />} />
        <Route path="/moments" element={<Navigate to="/storyline" replace />} />
        <Route path="/moments/:momentId" element={<MomentPage />} />
        <Route path="/mechanics" element={<MechanicsPage />} />
        <Route path="/maps" element={<MapsPage />} />
        <Route path="/maps/:mapId" element={<MapPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/history" element={<WatchHistoryPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
    </>
  );
}
