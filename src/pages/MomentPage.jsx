import { Link, useParams } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import Badge from '../components/common/Badge';
import CreatorBadge from '../components/creators/CreatorBadge';
import VideoCard from '../components/videos/VideoCard';
import useMoments from '../hooks/useMoments';
import useArchive from '../hooks/useArchive';
import useT from '../hooks/useT';
import useDocumentTitle from '../hooks/useDocumentTitle';
import NotFoundPage from './NotFoundPage';
import { CREATOR_ORDER } from '../config/creators';
import { ROUTES } from '../config/routes';
import { TIER_LABEL } from '../utils/moments';

// One event, shown from every creator's point of view side by side.
export default function MomentPage() {
  const { momentId } = useParams();
  const t = useT();
  const { creators } = useArchive();
  const moments = useMoments();
  const i = moments.findIndex((m) => m.id === momentId);
  const m = moments[i];
  useDocumentTitle(m ? m.short : 'Moment');
  if (!m) return <NotFoundPage />;
  const prev = moments[i - 1]; const next = moments[i + 1];
  const cols = creators.filter((c) => CREATOR_ORDER.includes(c.id));
  return (
    <PageContainer>
      <div className="stack">
        <div className="row"><Badge variant={m.tier === 'key' ? 'gold' : undefined}>{TIER_LABEL[m.tier]}</Badge><span className="muted small">#{m.num}</span></div>
        <h1 className="spoiler-item">{m.title}</h1>
        <p className="prose spoiler-item">{m.description}</p>
      </div>
      <h2 style={{ marginTop: 24 }}>{t('See it from each view')}</h2>
      <div className="moment-cols">
        {cols.map((c) => (
          <section key={c.id} className="moment-col stack">
            <CreatorBadge creatorId={c.id} variant="gold" />
            {(m.byCreator[c.id] || []).length
              ? m.byCreator[c.id].map((v) => <VideoCard key={v.id} video={v} />)
              : <p className="muted small moment-empty">{t('No episode shows this moment from here.')}</p>}
          </section>
        ))}
      </div>
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 24 }}>
        {prev ? <Link className="link" to={ROUTES.moment(prev.id)}>← {t('Previous moment')}</Link> : <span />}
        {next ? <Link className="link" to={ROUTES.moment(next.id)}>{t('Next moment')} →</Link> : <span />}
      </div>
      <p className="muted small" style={{ marginTop: 24 }}>{t('Events from unstable-atlas/timeline, based on the Unstable Universe Wiki (CC BY-SA 3.0).')}</p>
    </PageContainer>
  );
}
