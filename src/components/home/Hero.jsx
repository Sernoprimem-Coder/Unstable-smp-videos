import AboutUnstable, { CreatorStrip } from './AboutUnstable';
import { Link, useNavigate } from 'react-router-dom';
import { Film, GitBranch, Shuffle } from 'lucide-react';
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
  const { videos } = useArchive();
  const navigate = useNavigate();
  const newest = videos.reduce((b, v) => (!b || v.uploadDate > b.uploadDate ? v : b), null);
  return (
    <section className="hero hero-x">
      {newest && <Link className="hero-shot" to={ROUTES.video(newest.id)}><Thumbnail key={newest.id} video={newest} alt={newest.title} loading="eager" /><span>▶ {newest.title}</span></Link>}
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
