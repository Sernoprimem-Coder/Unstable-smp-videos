import ErrorBoundary from '../components/common/ErrorBoundary';
import { ArchiveProvider } from '../context/ArchiveContext';
import { FavoritesProvider } from '../context/FavoritesContext';
import { WatchHistoryProvider } from '../context/WatchHistoryContext';
import { PwaProvider } from '../context/PwaContext';
import { SettingsProvider } from '../context/SettingsContext';
import { TheaterProvider } from '../context/TheaterContext';
import { MiniPlayerProvider } from '../context/MiniPlayerContext';

export default function AppProviders({ children }) {
  return (
    <ErrorBoundary>
      <PwaProvider><SettingsProvider><ArchiveProvider>
        <FavoritesProvider>
          <WatchHistoryProvider><TheaterProvider><MiniPlayerProvider>{children}</MiniPlayerProvider></TheaterProvider></WatchHistoryProvider>
        </FavoritesProvider>
      </ArchiveProvider></SettingsProvider></PwaProvider>
    </ErrorBoundary>
  );
}
