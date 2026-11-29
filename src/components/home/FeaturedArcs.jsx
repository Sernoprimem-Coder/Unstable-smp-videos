import ArcCard from '../arcs/ArcCard';
import Button from '../common/Button';
import useArchive from '../../hooks/useArchive';
import { ROUTES } from '../../config/routes';

import useT from '../../hooks/useT';

export default function FeaturedArcs() {
  const t = useT();
  const { arcs } = useArchive();
  const byRecent = [...arcs].sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)));
  const featured = (arcs.some((a) => a.featured) ? arcs.filter((a) => a.featured) : byRecent).slice(0, 3);
  if (!featured.length) return null;
  return (
    <section className="section">
      <div className="section-head"><h2>{t('Featured story arcs')}</h2><Button variant="ghost" size="sm" to={ROUTES.arcs}>{t('All arcs')}</Button></div>
      <div className="card-grid">{featured.map((a) => <ArcCard key={a.id} arc={a} />)}</div>
    </section>
  );
}
