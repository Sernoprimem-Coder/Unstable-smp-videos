import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import CreatorBadge from '../creators/CreatorBadge';
import useT from '../../hooks/useT';
import { ROUTES } from '../../config/routes';
import { TIER_LABEL } from '../../utils/moments';

export default function MomentCard({ moment }) {
  const t = useT();
  return (
    <Link to={ROUTES.moment(moment.id)} className="card card-link stack">
      <div className="row"><Badge variant={moment.tier === 'key' ? 'gold' : undefined}>{TIER_LABEL[moment.tier]}</Badge><span className="muted small">#{moment.num}</span></div>
      <h3 className="spoiler-item">{moment.title}</h3>
      <div className="tag-list">{Object.keys(moment.byCreator).map((id) => <CreatorBadge key={id} creatorId={id} />)}</div>
      {moment.viewpoints > 1 && <span className="muted small">{moment.viewpoints} {t('viewpoints')}</span>}
    </Link>
  );
}
