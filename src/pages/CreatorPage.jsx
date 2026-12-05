import { useParams } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import CreatorProfile from '../components/creators/CreatorProfile';
import CreatorVideoList from '../components/creators/CreatorVideoList';
import ArcCard from '../components/arcs/ArcCard';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getCreatorStats, getVideosForCreator } from '../services/archiveService';
import { ROUTES } from '../config/routes';
import T from '../components/common/T';
import NewSince from '../components/videos/NewSince';

export default function CreatorPage() {
  const { creatorId } = useParams();
  const archive = useArchive();
  const creator = archive.index.creators[creatorId];
  useDocumentTitle(creator?.name || 'Creator not found');
  if (!creator) return <PageContainer><EmptyState title="Creator not found" action={<Button to={ROUTES.creators}><T>All creators</T></Button>} /></PageContainer>;
  const arcs = getCreatorStats(archive, creator.id).arcIds.map((id) => archive.index.arcs[id]).filter(Boolean);
  return (
    <PageContainer>
      <CreatorProfile creator={creator} />
      <NewSince key={creator.id} seenKey={`creator:${creator.id}`} videos={getVideosForCreator(archive, creator.id)} />
      {arcs.length > 0 && <section className="section"><div className="section-head"><h2><T>Story arcs</T></h2></div><div className="card-grid">{arcs.map((a) => <ArcCard key={a.id} arc={a} />)}</div></section>}
      <CreatorVideoList creatorId={creator.id} />
    </PageContainer>
  );
}
