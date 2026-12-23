import { HashRouter } from 'react-router-dom';
import AppProviders from './AppProviders';
import AppRoutes from './AppRoutes';
import AppLayout from '../components/layout/AppLayout';
import LaunchShow from '../components/layout/LaunchShow';

// HashRouter keeps refreshes working on GitHub Pages (no server-side rewrites).
export default function App() {
  return (
    <AppProviders>
      <HashRouter>
        <AppLayout>
          <AppRoutes />
        </AppLayout>
        <LaunchShow />
      </HashRouter>
    </AppProviders>
  );
}
