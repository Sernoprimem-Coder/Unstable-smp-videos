import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import CreatorAvatar from '../creators/CreatorAvatar';
import Thumbnail from '../common/Thumbnail';
import useArchive from '../../hooks/useArchive';
import useWatchHistory from '../../hooks/useWatchHistory';
import { getVideosForArc, creatorName } from '../../services/archiveService';
import { formatDate } from '../../utils/formatDate';
import { ROUTES } from '../../config/routes';
import T from '../common/T';
import useT from '../../hooks/useT';

// Every video of the arc in story order. Swipe (or use the arrows); the current video is highlighted and centered.
function ArcCarousel({ list, currentId }) {
  const t = useT();
  const archive = useArchive();
  const { isWatched } = useWatchHistory();
  const trackRef = useRef(null);
  useEffect(() => {
    const track = trackRef.current;
    const card = track?.querySelector('[aria-current="true"]');
    if (!track || !card) return;
    const tr = track.getBoundingClientRect(); const cr = card.getBoundingClientRect();
    track.scrollBy({ left: cr.left + cr.width / 2 - (tr.left + tr.width / 2) });
  }, [currentId, list.length]);
  return (
    <div className="arc-carousel">
      <div className="arc-track" ref={trackRef}>
        {list.map((v, n) => (
          <Link key={v.id} to={ROUTES.video(v.id)} className={`arc-slide card-link${v.id === currentId ? ' is-current' : ''}`} aria-current={v.id === currentId ? 'true' : undefined}>
            <div className="thumb"><Thumbnail video={v} /><span className="arc-num">{n + 1}</span>{isWatched(v.id) && <span className="arc-done"><Check size={13} aria-label={t('watched')} /></span>}</div>
            <strong className="spoiler-item arc-slide-title">{v.title}</strong>
            <span className="muted small creator-chip"><CreatorAvatar creator={archive.index.creators[v.creatorId] || { name: v.creatorId }} size={18} />{creatorName(archive, v.creatorId)} · {formatDate(v.uploadDate)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

// Where this video sits in its story arc(s): previous, next and what to watch after.
export default function StoryLine({ video }) {
  const t = useT();
  const archive = useArchive();
  const { isWatched } = useWatchHistory();
  const arcs = (video.arcIds || []).map((id) => archive.index.arcs[id]).filter(Boolean);
  if (!arcs.length) return null;
  return (
    <section className="section stack" aria-label={t('Storyline')}>
      <div className="section-head"><h2><T>Storyline</T></h2></div>
      {arcs.map((arc) => {
        const list = getVideosForArc(archive, arc.id);
        const i = list.findIndex((v) => v.id === video.id);
        if (i < 0) return null;
        const watched = list.filter((v) => isWatched(v.id)).length;
        return (
          <div key={arc.id} className="card stack storyline">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h3><Link to={ROUTES.arc(arc.id)} className="link">{arc.title}</Link></h3>
              <span className="muted small">{t('Part')} {i + 1} {t('of')} {list.length} · {watched} {t('watched')}</span>
            </div>
            <div className="progress-bar" aria-hidden="true"><span style={{ width: `${(watched / list.length) * 100}%` }} /></div>
            <ArcCarousel list={list} currentId={video.id} />
          </div>
        );
      })}
    </section>
  );
}
