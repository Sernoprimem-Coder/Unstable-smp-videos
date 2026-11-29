import { Link } from 'react-router-dom';
import ArcTimeline from './ArcTimeline';
import { Play, ChevronRight } from 'lucide-react';
import Button from '../common/Button';
import useWatchHistory from '../../hooks/useWatchHistory';
import CreatorAvatar from '../creators/CreatorAvatar';
import EmptyState from '../common/EmptyState';
import useArchive from '../../hooks/useArchive';
import { getVideosForArc } from '../../services/archiveService';
import { formatDate } from '../../utils/formatDate';
import { ROUTES } from '../../config/routes';
import T from '../common/T';
import Count from '../common/Count';

export default function ArcDetails({ arc }) {
  const archive = useArchive();
  const videos = getVideosForArc(archive, arc.id);
  const { isWatched } = useWatchHistory();
  const watched = videos.filter((v) => isWatched(v.id)).length;
  const nextUp = videos.find((v) => !isWatched(v.id)) || videos[0];
  const characters = (arc.characterIds || []).map((id) => archive.index.characters[id]).filter(Boolean);
  const locations = (arc.locationIds || []).map((id) => archive.index.locations[id]).filter(Boolean);
  const events = (arc.eventIds || []).map((id) => archive.index.events[id]).filter(Boolean);
  const perCreator = archive.creators.map((c) => ({ c, n: videos.filter((v) => v.creatorId === c.id).length })).filter((x) => x.n);
  return (
    <div className="split">
      <div className="stack">
        <h1>{arc.title}</h1>
        {arc.description && <p className="prose">{arc.description}</p>}
        {videos.length > 0 && (
          <div className="stack">
            <div className="progress-bar" aria-hidden="true"><span style={{ width: `${(watched / videos.length) * 100}%` }} /></div>
            <div className="row"><span className="muted small">{watched} <T>of</T> {videos.length} <T>watched</T></span><Button variant="primary" icon={Play} to={ROUTES.video(nextUp.id)}>{watched ? 'Continue storyline' : 'Start storyline'}</Button></div>
          </div>
        )}
        <div className="section-head"><h2><T>Videos in order</T></h2></div>
        {videos.length ? <ArcTimeline videos={videos} /> : <EmptyState title="No videos linked" message="Add this arc's id to a video's arcIds." />}
      </div>
      <aside className="stack">
        {videos.length > 0 && (
          <div className="card arc-overview">
            <div><strong>{videos.length}</strong><span><T>{videos.length === 1 ? 'video' : 'videos'}</T></span></div>
            <div><strong>{perCreator.length}</strong><span><T>{perCreator.length === 1 ? 'creator' : 'creators'}</T></span></div>
            <div><strong>{watched}</strong><span><T>watched</T></span></div>
          </div>
        )}
        <div className="card arc-creators">
          <h3><T>Watch this arc from</T></h3>
          <p className="muted small"><T>Pick a creator to see only their videos of this arc.</T></p>
          {perCreator.length ? (
            <ul className="arc-creator-list">
              {perCreator.map(({ c, n }) => (
                <li key={c.id}>
                  <Link to={`${ROUTES.videos}?arc=${arc.id}&creator=${c.id}`} className="arc-creator-row">
                    <CreatorAvatar creator={c} size={40} />
                    <span className="arc-creator-name">{c.name}</span>
                    <span className="arc-creator-count"><Count n={n} word="video" /></span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="muted small"><T>No creators yet.</T></p>}
        </div>
        {characters.length > 0 && <div className="card stack"><h3><T>Characters</T></h3><div className="tag-list">{characters.map((c) => <Link key={c.id} to={ROUTES.character(c.id)} className="badge">{c.name}</Link>)}</div></div>}
        {locations.length > 0 && <div className="card stack"><h3><T>Locations</T></h3><div className="tag-list">{locations.map((l) => <Link key={l.id} to={l.mapId ? ROUTES.map(l.mapId) : ROUTES.maps} className="badge">{l.name}</Link>)}</div></div>}
        {events.length > 0 && <div className="card stack"><h3><T>Events</T></h3><ul className="list-plain">{events.map((e) => <li key={e.id}>{e.title}{e.date ? <span className="muted"> ({formatDate(e.date)})</span> : null}</li>)}</ul></div>}
      </aside>
    </div>
  );
}
