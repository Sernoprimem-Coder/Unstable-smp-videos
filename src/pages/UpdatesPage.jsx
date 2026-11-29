import PageContainer from '../components/layout/PageContainer';
import UpdateFeed from '../components/updates/UpdateFeed';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function UpdatesPage() {
  useDocumentTitle('Updates');
  return (
    <PageContainer title="Updates" description="New videos, metadata fixes, wiki refreshes and the repository's commit history.">
      <UpdateFeed />
    </PageContainer>
  );
}
