import { Inbox } from 'lucide-react';
import useT from '../../hooks/useT';

export default function EmptyState({ icon: Icon = Inbox, title, message, action }) {
  const t = useT();
  return (
    <div className="state" role="status">
      <Icon size={32} aria-hidden="true" />
      <h3>{t(title)}</h3>
      {message && <p>{t(message)}</p>}
      {action}
    </div>
  );
}
