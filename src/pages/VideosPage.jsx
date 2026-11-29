import { Shuffle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import VideoFilters from '../components/videos/VideoFilters';
import VideoGrid from '../components/videos/VideoGrid';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import useArchive from '../hooks/useArchive';
import useVideoFilters from '../hooks/useVideoFilters';
import useDocumentTitle from '../hooks/useDocumentTitle';
import T from '../components/common/T';

export default function VideosPage() {
  const { videos } = useArchive();
  const { filters, setFilter, reset, filtered, isFiltered } = useVideoFilters(videos);
  const navigate = useNavigate();
  useDocumentTitle('Videos');
  return (
    <PageContainer title="Videos" description="The full archive from Wemmbu, Parrot, Spoke and FlameFrags." actions={videos.length > 0 && <Button size="sm" icon={Shuffle} onClick={() => navigate(`/videos/${videos[Math.floor(Math.random() * videos.length)].id}`)}><T>Surprise me</T></Button>}>
      {videos.length === 0 ? (
        <EmptyState title="No videos yet" message="Add records to src/data/videos.json or run the Update videos workflow." />
      ) : (
        <>
          <VideoFilters filters={filters} setFilter={setFilter} reset={reset} isFiltered={isFiltered} total={videos.length} shown={filtered.length} />
          {filtered.length ? <VideoGrid videos={filtered} layout={filters.view} /> : <EmptyState title="No videos match" message="Try a different search or clear your filters." action={<Button onClick={reset}><T>Reset filters</T></Button>} />}
        </>
      )}
    </PageContainer>
  );
}
