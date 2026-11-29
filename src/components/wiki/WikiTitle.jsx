import CreatorAvatar from '../creators/CreatorAvatar';
import useArchive from '../../hooks/useArchive';

// Wiki pages about a creator (ParrotX2, Wemmbu, SpokeIsHere, FlameFrags) are matched to the creator entry
// by id, YouTube handle or name, so their channel picture can be shown next to the title.
export function findCreatorForArticle(archive, article) {
  if (article.category !== 'Creator') return null;
  const key = (article.id || '').toLowerCase();
  const title = (article.title || '').toLowerCase();
  return archive.creators.find((c) => c.id.toLowerCase() === key
    || (c.handle || '').replace(/^@/, '').toLowerCase() === key
    || c.name.toLowerCase() === title) || null;
}

export default function WikiTitle({ article, as: Tag = 'h3', size = 32 }) {
  const archive = useArchive();
  const creator = findCreatorForArticle(archive, article);
  if (!creator) return <Tag>{article.title}</Tag>;
  return (
    <Tag className="title-with-avatar">
      <CreatorAvatar creator={creator} size={size} />
      <span>{article.title}</span>
    </Tag>
  );
}
