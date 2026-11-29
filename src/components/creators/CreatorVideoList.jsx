import { useMemo } from 'react';
import VideoFilters from '../videos/VideoFilters';
import VideoGrid from '../videos/VideoGrid';
import EmptyState from '../common/EmptyState';
import useVideoFilters from '../../hooks/useVideoFilters';
import useArchive from '../../hooks/useArchive';
import { getVideosForCreator } from '../../services/archiveService';
import T from '../common/T';

export default function CreatorVideoList({ creatorId }) {
  const archive = useArchive();
  const source = useMemo(() => getVideosForCreator(archive, creatorId), [archive, creatorId]);
  const fixed = useMemo(() => ({ creator: creatorId }), [creatorId]);
  const { filters, setFilter, reset, filtered, isFiltered } = useVideoFilters(source, fixed);
  return (
    <section className="section">
      <div className="section-head"><h2><T>Videos</T></h2></div>
      {source.length === 0 ? <EmptyState title="No videos yet" message="This creator has no archived videos." /> : (
        <>
          <VideoFilters filters={filters} setFilter={setFilter} reset={reset} isFiltered={isFiltered} total={source.length} shown={filtered.length} hideCreators />
          {filtered.length ? <VideoGrid videos={filtered} layout={filters.view} /> : <EmptyState title="No matches" message="Try clearing a filter." />}
        </>
      )}
    </section>
  );
}
