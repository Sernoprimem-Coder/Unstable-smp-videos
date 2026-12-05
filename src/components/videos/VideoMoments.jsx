import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import useMoments from '../../hooks/useMoments';
import useArchive from '../../hooks/useArchive';
import Thumbnail from '../common/Thumbnail';
import CreatorAvatar from '../creators/CreatorAvatar';
import { creatorName } from '../../services/archiveService';
import { momentsForVideo, momentRange, momentTimeKey } from '../../utils/moments';
import { ROUTES } from '../../config/routes';
import T from '../common/T';
import MomentTimeEditor from './MomentTimeEditor';
import TimeChip from './TimeChip';
import useMomentTimes from '../../hooks/useMomentTimes';

// Story moments this episode shows; each one opens the side-by-side creator view.
export default function VideoMoments({ video }) {
  const archive = useArchive();
  const { saved, setTime } = useMomentTimes();
  const list = momentsForVideo(useMoments(), video);
  if (!list.length) return null;
  return (
    <section className="section">
      <div className="section-head"><h2><T>Moments in this episode</T></h2></div>
      <ul className="stack list-plain">
        {list.map((m) => {
          const v = m.videos.find((x) => x.id === video.id) || m.videos[0];
          const ids = Object.keys(m.byCreator);
          const range = momentRange(m, v, saved);
          return (
            <li key={m.id}>
              <Link className="link spoiler-item mech-moment" to={ROUTES.moment(m.id)}>
                {v && <span className="mm-thumb"><Thumbnail video={v} alt="" /></span>}
                <span className="mm-info">
                  <span className="mm-title">#{m.num} · {m.short}{range && v.id !== video.id && <span className="mm-time"><Clock size={12} aria-hidden="true" />{range.label}</span>}{m.viewpoints > 1 && <span className="muted small"> · {m.viewpoints} <T>viewpoints</T></span>}</span>
                  {ids.length > 0 && (
                    <span className="mm-creators">
                      {ids.map((id) => (
                        <span key={id} className="mm-creator">
                          <CreatorAvatar creator={archive.index.creators[id] || { name: creatorName(archive, id) }} size={20} />
                          <span>{creatorName(archive, id)}</span>
                        </span>
                      ))}
                    </span>
                  )}
                </span>
              </Link>
              {range && v.id === video.id && <TimeChip videoId={video.id} seconds={range.start} label={range.label} />}
              {v?.legacyId && <MomentTimeEditor current={range ? range.label.replace(' – ', '-') : ''} onSave={(val) => setTime(momentTimeKey(m, v), val)} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
