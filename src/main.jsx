import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { migrateLegacyStorage } from './services/legacyMigration';
import './styles/index.css';
import './styles/pro.css';

migrateLegacyStorage(); // must run before the providers read localStorage

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
