import { BarChart3, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import CreatorAvatar from '../components/creators/CreatorAvatar';
import useArchive from '../hooks/useArchive';
import useWatchHistory from '../hooks/useWatchHistory';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useT from '../hooks/useT';
import { computeWatchStats, splitHours } from '../utils/watchStats';
import { ROUTES } from '../config/routes';
import T from '../components/common/T';

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

export default function StatsPage() {
  const t = useT();
  const archive = useArchive();
  const { history } = useWatchHistory();
  useDocumentTitle('Stats');
  const s = computeWatchStats(archive, history);
  const time = (seconds) => { const h = splitHours(seconds); return `${h.value} ${t(h.unit)}`; };
  const empty = s.totalSeconds === 0 && s.watchedCount === 0;
  const approx = s.estimatedCount > 0 ? '≈ ' : '';

  return (
    <PageContainer title="Stats" description="Built from your watch history. Everything stays on this device.">
      {empty ? (
        <EmptyState icon={BarChart3} title="No stats yet" message="Watch a video or mark it as watched and your stats show up here." action={<Button to={ROUTES.videos}><T>Browse videos</T></Button>} />
      ) : (
        <>
          <section className="section" aria-label={t('Overview')}>
            <div className="stats-grid">
              <div className="stat"><strong>{approx}{time(s.totalSeconds)}</strong><span><T>Time watched</T></span></div>
              <div className="stat"><strong>{s.watchedCount} / {s.totalVideos}</strong><span>{pct(s.watchedCount, s.totalVideos)}% <T>of the archive watched</T></span></div>
              <div className="stat">
                {s.favorite ? (
                  <Link to={ROUTES.creator(s.favorite.creator.id)} className="stat-link">
                    <strong className="stat-creator"><CreatorAvatar creator={s.favorite.creator} size={30} />{s.favorite.creator.name}</strong>
                  </Link>
                ) : <strong>-</strong>}
                <span><T>Favorite creator (most watched)</T></span>
              </div>
              <div className="stat"><strong>{s.arcsFinished} / {s.arcs.length}</strong><span><T>Arcs finished</T></span></div>
            </div>
            {s.estimatedCount > 0 && <p className="muted small" style={{ marginTop: 'var(--space-3)' }}><T>Some watched videos have no saved length yet, so they are counted at the average video length.</T></p>}
          </section>

          <section className="section" aria-label={t('Creators')}>
            <div className="section-head"><h2><T>Creators</T></h2></div>
            <div className="stat-rows is-two">
              {s.creators.map((c, i) => (
                <div key={c.creator.id} className="card stat-row">
                  <div className="stat-row-head">
                    <Link to={ROUTES.creator(c.creator.id)} className="stat-row-title link"><CreatorAvatar creator={c.creator} size={36} />{c.creator.name}</Link>
                    {i === 0 && s.favorite && <Badge variant="gold">Most watched</Badge>}
                  </div>
                  <div className="progress-bar" aria-hidden="true"><span style={{ width: `${pct(c.watched, c.total)}%` }} /></div>
                  <span className="muted small">{c.watched} / {c.total} {t('videos')} · {time(c.seconds)}</span>
                </div>
              ))}
            </div>
          </section>

          {s.arcs.length > 0 && (
            <section className="section" aria-label={t('Story arcs')}>
              <div className="section-head"><h2><T>Story arcs</T></h2><span className="muted small">{s.arcsFinished} / {s.arcs.length} {t('finished')}</span></div>
              <div className="stat-rows">
                {s.arcs.map((a) => (
                  <div key={a.arc.id} className="card stat-row">
                    <div className="stat-row-head">
                      <Link to={ROUTES.arc(a.arc.id)} className="stat-row-title link">{a.arc.title}</Link>
                      {a.finished
                        ? <Badge variant="success"><Check size={12} aria-hidden="true" /><T>Finished</T></Badge>
                        : <span className="muted small">{a.watched} / {a.total}</span>}
                    </div>
                    <div className="progress-bar" aria-hidden="true"><span style={{ width: `${pct(a.watched, a.total)}%` }} /></div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </PageContainer>
  );
}
