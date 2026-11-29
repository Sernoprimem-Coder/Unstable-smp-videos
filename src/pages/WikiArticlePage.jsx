import { useParams } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import WikiArticle from '../components/wiki/WikiArticle';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { ROUTES } from '../config/routes';
import T from '../components/common/T';

export default function WikiArticlePage() {
  const { articleId } = useParams();
  const article = useArchive().index.wiki[articleId];
  useDocumentTitle(article?.title || 'Article not found');
  if (!article) return <PageContainer><EmptyState title="Article not found" action={<Button to={ROUTES.wiki}><T>Back to wiki</T></Button>} /></PageContainer>;
  return <PageContainer><WikiArticle article={article} /></PageContainer>;
}
