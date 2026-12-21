import AboutUnstable, { CreatorStrip } from './AboutUnstable';
import { Link, useNavigate } from 'react-router-dom';
import { ExternalLink, Film, GitBranch, Play, Shuffle, Waypoints } from 'lucide-react';
import CreatorAvatar from '../creators/CreatorAvatar';
import { formatDuration } from '../../utils/formatDuration';
import { getWatchUrl } from '../../services/youtubeService';
import '../../styles/hero-feature.css';
import useArchive from '../../hooks/useArchive';
import Thumbnail from '../common/Thumbnail';
import Button from '../common/Button';
import InstallButton from '../pwa/InstallButton';
import CountUp from '../common/CountUp';
import { APP_CONFIG } from '../../app/AppConfig';
import { ROUTES } from '../../config/routes';
import useT from '../../hooks/useT';
import { formatDate } from '../../utils/formatDate';

export default function Hero({ videoCount, latestUpload }) {
  const t = useT();
  const archive = useArchive();
  const { videos } = archive;
  const navigate = useNavigate();
  const newest = videos.reduce((b, v) => (!b || v.uploadDate > b.uploadDate ? v : b), null);
  return (
    <section className="hero hero-x">
      {newest && (() => {
        const creator = archive.index.creators[newest.creatorId];
        const arc = archive.index.arcs[(newest.arcIds || [])[0]];
        const sum = archive.index.summaries[newest.summaryId]?.summary || '';
        const short = sum.length > 230 ? `${sum.slice(0, 230).replace(/\s+\S*$/, '')}…` : sum;
        return (
          <article className="hero-feature" aria-label={t('Newest episode')}>
            <div className="hf-bg" aria-hidden="true"><Thumbnail video={newest} small alt="" loading="eager" /></div>
            <Link className="hf-poster" to={ROUTES.video(newest.id)} aria-label={newest.title}>
              <Thumbnail key={newest.id} video={newest} alt={newest.title} loading="eager" />
              <span className="hf-play" aria-hidden="true"><Play size={30} /></span>
              {formatDuration(newest.duration) && <i className="hf-dur">{formatDuration(newest.duration)}</i>}
            </Link>
            <div className="hf-info">
              <span className="hf-tag">{t('NEW')} · {formatDate(newest.uploadDate)}</span>
              <h2 className="spoiler-item">{newest.title}</h2>
              <div className="hf-who">{creator && <CreatorAvatar creator={creator} size={34} />}<span>{creator?.name}</span>{arc && <Link to={ROUTES.arc(arc.id)} className="hf-arc">{arc.title}</Link>}</div>
              {short && <p className="hf-sum spoiler-item">{short}</p>}
              <div className="hf-acts">
                <Link to={ROUTES.video(newest.id)} className="hf-go"><Play size={18} />{t('Watch now')}</Link>
                <a href={getWatchUrl(newest.id)} target="_blank" rel="noopener noreferrer" className="hf-sec"><ExternalLink size={16} />YouTube</a>
                <Link to={ROUTES.storyline} className="hf-sec"><Waypoints size={16} />{t('Storyline')}</Link>
              </div>
            </div>
          </article>
        );
      })()}
      <div className="hero-top">
        <img className="hero-icon" src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width="80" height="80" />
        <span className="eyebrow">{t('Unofficial fan-made story database')}</span>
      </div>
      <div className="hero-title">
        <h1>{APP_CONFIG.name}</h1>
        <AboutUnstable />
      </div>
      <CreatorStrip named />
      <p className="hero-tag">{t('One world, countless stories.')}</p>
      <p className="hero-copy">{t('Follow the Unstable SMP from every creator perspective. Explore the episode timeline, story arcs, wiki, world atlas and your own watch progress, all in one organised archive.')}{videoCount === 0 ? ` ${t('The archive has no videos yet.')}` : ''}</p>
      <div className="row">
        <Button variant="primary" icon={Film} to={ROUTES.videos}>{t('Browse videos')}</Button>
        <Button icon={GitBranch} to={ROUTES.arcs}>{t('Story arcs')}</Button>
        <Button icon={Shuffle} onClick={() => videos.length && navigate(ROUTES.video(videos[Math.floor(Math.random() * videos.length)].id))}>{t('Surprise me')}</Button>
        <InstallButton />
      </div>
      <p className="muted small hero-meta">
        <span className="hero-stat"><CountUp value={videoCount} /> {t('indexed episodes')}</span>
        {latestUpload && <span className="hero-stat">{t('Latest upload')}: {formatDate(latestUpload)}</span>}
      </p>
    </section>
  );
}
