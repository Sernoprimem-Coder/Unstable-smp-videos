import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import WikiTitle from './WikiTitle';
import { ROUTES } from '../../config/routes';

export default function WikiCard({ article }) {
  return (
    <Link to={ROUTES.wikiArticle(article.id)} className="card card-link stack">
      <div className="row">{article.category && <Badge variant="gold">{article.category}</Badge>}<Badge>{article.official ? 'Creator-confirmed' : 'Community'}</Badge></div>
      <WikiTitle article={article} as="h3" size={32} />
      {article.summary && <p className="secondary small">{article.summary}</p>}
    </Link>
  );
}
