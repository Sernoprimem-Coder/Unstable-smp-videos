import UpdateCard from '../updates/UpdateCard';
import Button from '../common/Button';
import useArchive from '../../hooks/useArchive';
import { ROUTES } from '../../config/routes';
import T from '../common/T';

export default function RecentUpdates() {
  const { updates } = useArchive();
  if (!updates.length) return null;
  return (
    <section className="section">
      <div className="section-head"><h2><T>Recently updated</T></h2><Button variant="ghost" size="sm" to={ROUTES.updates}><T>All updates</T></Button></div>
      <div className="card-grid">{updates.slice(0, 3).map((u) => <UpdateCard key={u.id} update={u} />)}</div>
    </section>
  );
}
