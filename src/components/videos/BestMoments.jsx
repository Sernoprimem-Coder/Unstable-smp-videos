import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import useMoments from '../../hooks/useMoments';
import useMomentTimes from '../../hooks/useMomentTimes';
import useT from '../../hooks/useT';
import MomentTimeEditor from './MomentTimeEditor';
import CustomEvents from './CustomEvents';
import TimeChip from './TimeChip';
import { momentsForVideo, momentRange, momentTimeKey } from '../../utils/moments';
import { ROUTES } from '../../config/routes';

// The standout moments of this video (Key first, then Notable), each with where it happens in the video.
export default function BestMoments({ video }) {
  const t = useT();
  const { saved, setTime } = useMomentTimes();
  const best = momentsForVideo(useMoments(), video)
    .filter((m) => m.tier === 'key' || m.tier === 'notable')
    .sort((a, b) => (a.tier === 'key' ? 0 : 1) - (b.tier === 'key' ? 0 : 1) || a.day - b.day);
  return (
    <section className="card stack best-moments">
      <h3 className="card-title"><Star size={18} aria-hidden="true" />{t('Best moments')}</h3>
      {best.length > 0 && <ul className="stack list-plain">
        {best.map((m) => {
          const range = momentRange(m, video, saved);
          return (
            <li key={m.id} className="bm-row">
              <div className="bm-line">
                <Link className="link spoiler-item" to={ROUTES.moment(m.id)}>#{m.num} · {m.short}</Link>
                {m.tier === 'key' && <span className="badge badge-gold">{t('Key')}</span>}
                {range && <TimeChip videoId={video.id} seconds={range.start} label={range.label} />}
              </div>
              <MomentTimeEditor current={range ? range.label.replace(' – ', '-') : ''} onSave={(val) => setTime(momentTimeKey(m, video), val)} />
            </li>
          );
        })}
      </ul>}
      <CustomEvents videoId={video.id} hasOfficial={best.length > 0} />
    </section>
  );
}
