import PageContainer from '../components/layout/PageContainer';
import CollectionsHub from '../components/home/CollectionsHub';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function CollectionsPage() {
  useDocumentTitle('Video collections');
  return <PageContainer title="Video collections"><CollectionsHub /></PageContainer>;
}
