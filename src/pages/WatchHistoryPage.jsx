import { History, Trash2 } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import VideoGrid from '../components/videos/VideoGrid';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import useArchive from '../hooks/useArchive';
import useWatchHistory from '../hooks/useWatchHistory';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { ROUTES } from '../config/routes';
import CollectionsHub from '../components/home/CollectionsHub';
import YearRecap from '../components/home/YearRecap';
import T from '../components/common/T';

export default function WatchHistoryPage() {
  const archive = useArchive();
  const { historyIds, inProgressIds, isWatched, clearHistory } = useWatchHistory();
  const inProgress = inProgressIds.map((id) => archive.index.videos[id]).filter(Boolean);
  const watched = historyIds.filter(isWatched).map((id) => archive.index.videos[id]).filter(Boolean);
  useDocumentTitle('Video collections');
  const empty = !inProgress.length && !watched.length;
  return (
    <PageContainer title="Video collections" actions={!empty && <Button size="sm" icon={Trash2} onClick={() => { if (window.confirm('Clear all watch history?')) clearHistory(); }}><T>Clear history</T></Button>}>
      <YearRecap />
      <CollectionsHub watched={empty ? <EmptyState icon={History} title="Nothing watched yet" message="Videos you play or mark as watched show up here." action={<Button to={ROUTES.videos}><T>Browse videos</T></Button>} /> : (
        <>
          {inProgress.length > 0 && <section className="section"><div className="section-head"><h2><T>Continue watching</T></h2></div><VideoGrid videos={inProgress} /></section>}
          {watched.length > 0 && <section className="section"><div className="section-head"><h2><T>Watched</T></h2></div><VideoGrid videos={watched} /></section>}
        </>
      )} />
    </PageContainer>
  );
}
