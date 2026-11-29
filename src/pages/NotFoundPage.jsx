import PageContainer from '../components/layout/PageContainer';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import useDocumentTitle from '../hooks/useDocumentTitle';
import T from '../components/common/T';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return <PageContainer><EmptyState title="Page not found" message="That page doesn't exist." action={<Button variant="primary" to="/"><T>Go home</T></Button>} /></PageContainer>;
}
