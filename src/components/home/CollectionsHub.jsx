import { useState } from 'react';
import { Link } from 'react-router-dom';
import VideoCard from '../videos/VideoCard';
import ArcCard from '../arcs/ArcCard';
import CreatorAvatar from '../creators/CreatorAvatar';
import useArchive from '../../hooks/useArchive';
import useViews, { shortNum } from '../../hooks/useViews';
import useT from '../../hooks/useT';
import { creatorName } from '../../services/archiveService';
import { ROUTES } from '../../config/routes';

const TABS = [['new', 'New this week'], ['stats', 'Creator statistics'], ['series', 'Events and series']];

export default function CollectionsHub({ watched }) {
  const archive = useArchive();
  const t = useT();
  const [tab, setTab] = useState(watched ? 'watched' : 'new');
  const views = useViews(tab === 'stats' ? archive.videos.map((v) => v.id) : []);
  const fresh = archive.videos.filter((v) => Date.now() - Date.parse(v.uploadDate) < 7 * 864e5).sort((a, b) => b.uploadDate.localeCompare(a.uploadDate));
  const rows = Object.entries(archive.videos.reduce((all, v) => {
    const r = (all[v.creatorId] ||= { videos: 0, views: 0, known: 0 });
    r.videos += 1;
    if (views[v.id] != null) { r.views += views[v.id]; r.known += 1; }
    return all;
  }, {})).sort((a, b) => b[1].views - a[1].views || b[1].videos - a[1].videos);
  const shown = fresh.length ? fresh : [...archive.videos].sort((x, y) => String(y.uploadDate).localeCompare(String(x.uploadDate))).slice(0, 4);
  const top = Math.max(1, ...rows.map(([, r]) => r.views));
  return (
    <div className="hub">
      <div className="pro-tabs">{(watched ? [['watched', 'Recently watched'], ...TABS] : TABS).map(([k, label]) => <button type="button" key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{t(label)}</button>)}</div>
      {tab === 'watched' && watched}
      {tab === 'new' && <>{!fresh.length && <p className="muted">{t('No new videos in the last 7 days.')}</p>}<div className="card-grid hub-new">{shown.map((v) => <VideoCard key={v.id} video={v} />)}</div></>}
      {tab === 'stats' && <div className="stat-list">{rows.map(([id, r]) => (
        <Link key={id} to={ROUTES.creator(id)} className={`stat-row c-${id}`}>
          <CreatorAvatar creator={archive.index.creators[id] || { name: creatorName(archive, id) }} size={52} />
          <div><h3>{creatorName(archive, id)}</h3><span>{r.videos} {t('videos')}</span></div>
          <b>{r.known ? shortNum(r.views) : '…'}<small>{t('views')}</small></b>
          <i style={{ width: `${(r.views / top) * 100}%` }} />
        </Link>))}</div>}
      {tab === 'series' && <div className="arc-list">{archive.arcs.map((a) => <ArcCard key={a.id} arc={a} />)}</div>}
    </div>
  );
}
