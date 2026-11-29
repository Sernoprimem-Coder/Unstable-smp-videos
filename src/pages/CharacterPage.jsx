import { useParams } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import CharacterProfile from '../components/characters/CharacterProfile';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { ROUTES } from '../config/routes';
import T from '../components/common/T';

export default function CharacterPage() {
  const { characterId } = useParams();
  const character = useArchive().index.characters[characterId];
  useDocumentTitle(character?.name || 'Character not found');
  if (!character) return <PageContainer><EmptyState title="Character not found" action={<Button to={ROUTES.characters}><T>All characters</T></Button>} /></PageContainer>;
  return <PageContainer><CharacterProfile character={character} /></PageContainer>;
}
