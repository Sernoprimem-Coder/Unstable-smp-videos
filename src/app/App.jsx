import { HashRouter } from 'react-router-dom';
import AppProviders from './AppProviders';
import AppRoutes from './AppRoutes';
import AppLayout from '../components/layout/AppLayout';
import Splash from '../components/layout/Splash';

// HashRouter keeps refreshes working on GitHub Pages (no server-side rewrites).
export default function App() {
  return (
    <AppProviders>
      <Splash />
      <HashRouter>
        <AppLayout>
          <AppRoutes />
        </AppLayout>
      </HashRouter>
    </AppProviders>
  );
}
