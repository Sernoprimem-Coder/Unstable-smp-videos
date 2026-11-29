import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Trophy } from 'lucide-react';
import useArchive from '../../hooks/useArchive';
import useWatchHistory from '../../hooks/useWatchHistory';
import useT from '../../hooks/useT';
import { computeWatchStats, splitHours } from '../../utils/watchStats';
import { ROUTES } from '../../config/routes';

const R = 34;
const C = 2 * Math.PI * R;

// Progress summary for returning viewers: ring + key numbers, links to the full Stats page.
export default function YourProgress() {
  const t = useT();
  const archive = useArchive();
  const { history } = useWatchHistory();
  const s = useMemo(() => computeWatchStats(archive, history), [archive, history]);
  if (!s.watchedCount) return null;
  const fraction = s.watchedCount / Math.max(1, s.totalVideos);
  const label = Math.max(1, Math.round(fraction * 100));
  const shown = Math.max(fraction, 0.02); // keep a visible dot for a very small share
  const h = splitHours(s.totalSeconds);
  return (
    <section className="section" aria-label={t('Your progress')}>
      <Link to={ROUTES.stats} className="progress-card">
        <div className="pc-ring" aria-hidden="true">
          <svg viewBox="0 0 84 84">
            <circle className="track" cx="42" cy="42" r={R} />
            <circle className="value" cx="42" cy="42" r={R} style={{ '--c': C, '--off': C * (1 - shown) }} />
          </svg>
          <b>{label}%</b>
        </div>
        <div className="pc-info">
          <span className="eyebrow">{t('Your progress')}</span>
          <strong>{s.watchedCount} / {s.totalVideos}<small>{t('videos watched')}</small></strong>
          <div className="pc-chips">
            <span className="pc-chip"><Clock size={13} aria-hidden="true" />{s.estimatedCount > 0 ? '≈ ' : ''}{h.value} {t(h.unit)} {t('watched')}</span>
            <span className="pc-chip"><Trophy size={13} aria-hidden="true" />{s.arcsFinished} / {s.arcs.length} {t('arcs finished')}</span>
          </div>
        </div>
        <span className="pc-cta">{t('View stats')}<ArrowRight size={15} aria-hidden="true" /></span>
      </Link>
    </section>
  );
}
