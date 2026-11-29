import PageContainer from '../components/layout/PageContainer';
import ArcCard from '../components/arcs/ArcCard';
import EmptyState from '../components/common/EmptyState';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function StoryArcsPage() {
  const { arcs } = useArchive();
  useDocumentTitle('Story arcs');
  return (
    <PageContainer title="Story arcs" description="Follow storylines across every creator's videos.">
      {arcs.length ? <div className="card-grid">{arcs.map((a) => <ArcCard key={a.id} arc={a} />)}</div> : <EmptyState title="No story arcs yet" message="Add arcs to src/data/arcs.json, then list their ids in each video's arcIds." />}
    </PageContainer>
  );
}
