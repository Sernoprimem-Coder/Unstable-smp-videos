import { Link } from 'react-router-dom';
import { Download, X } from 'lucide-react';
import usePwa from '../../hooks/usePwa';
import useT from '../../hooks/useT';
import useLocalStorage from '../../hooks/useLocalStorage';
import { APP_CONFIG } from '../../app/AppConfig';
import { ROUTES } from '../../config/routes';

// Small dismissible "install the app" card on the home page.
export default function InstallPromo() {
  const { canInstall, installed, install } = usePwa();
  const t = useT();
  const [dismissed, setDismissed] = useLocalStorage(APP_CONFIG.storageKeys.installDismissed, false);
  if (installed || dismissed) return null;
  return (
    <aside className="install-promo" aria-label={t('Install the app')}>
      <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width="44" height="44" />
      <div className="install-promo-text">
        <strong>{t('Install Unstable Archive')}</strong>
        <span>{t('Open it like a real app, even offline.')}</span>
      </div>
      {canInstall
        ? <button type="button" className="btn btn-sm btn-primary" onClick={install}><Download size={15} aria-hidden="true" />{t('Install app')}</button>
        : <Link className="btn btn-sm btn-outline" to={`${ROUTES.settings}?how=1`}>{t('How to install on my device')}</Link>}
      <button type="button" className="icon-btn" aria-label={t('Dismiss')} onClick={() => setDismissed(true)}><X size={16} aria-hidden="true" /></button>
    </aside>
  );
}
