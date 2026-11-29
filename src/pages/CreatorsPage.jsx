import PageContainer from '../components/layout/PageContainer';
import CreatorCard from '../components/creators/CreatorCard';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function CreatorsPage() {
  const { creators } = useArchive();
  useDocumentTitle('Creators');
  return (
    <PageContainer title="Creators" description="The four creators tracked in this archive.">
      <div className="card-grid creators-grid">{creators.map((c) => <CreatorCard key={c.id} creator={c} />)}</div>
    </PageContainer>
  );
}
