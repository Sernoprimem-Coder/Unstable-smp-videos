import { AlertTriangle } from 'lucide-react';
import Button from './Button';
import useT from '../../hooks/useT';

export default function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  const t = useT();
  return (
    <div className="state" role="alert">
      <AlertTriangle size={32} aria-hidden="true" />
      <h3>{t(title)}</h3>
      {message && <p>{t(message)}</p>}
      {onRetry && <Button onClick={onRetry}>{t('Try again')}</Button>}
    </div>
  );
}
