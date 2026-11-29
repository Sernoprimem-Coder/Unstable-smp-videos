import { useNavigate } from 'react-router-dom';
import { Download } from 'lucide-react';
import Button from '../common/Button';
import useT from '../../hooks/useT';
import usePwa from '../../hooks/usePwa';
import { ROUTES } from '../../config/routes';

// One-tap install where the browser supports it; otherwise opens the "how to install" steps.
export default function InstallButton({ variant = 'outline', size, className = '', children = 'Install app' }) {
  const { canInstall, installed, install } = usePwa();
  const navigate = useNavigate();
  const t = useT();
  if (installed) return null;
  const onClick = async () => {
    if (canInstall) await install();
    else navigate(`${ROUTES.settings}?how=1`);
  };
  return <Button variant={variant} size={size} className={className} icon={Download} onClick={onClick}>{t(children)}</Button>;
}
