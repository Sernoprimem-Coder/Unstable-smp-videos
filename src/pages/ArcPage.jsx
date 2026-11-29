import { useParams } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import ArcDetails from '../components/arcs/ArcDetails';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { ROUTES } from '../config/routes';
import T from '../components/common/T';

export default function ArcPage() {
  const { arcId } = useParams();
  const arc = useArchive().index.arcs[arcId];
  useDocumentTitle(arc?.title || 'Arc not found');
  if (!arc) return <PageContainer><EmptyState title="Arc not found" action={<Button to={ROUTES.arcs}><T>All arcs</T></Button>} /></PageContainer>;
  return <PageContainer><ArcDetails arc={arc} /></PageContainer>;
}
