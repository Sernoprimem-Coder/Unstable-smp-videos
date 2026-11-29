import { Heart, Trash2 } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import VideoGrid from '../components/videos/VideoGrid';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import useArchive from '../hooks/useArchive';
import useFavorites from '../hooks/useFavorites';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { ROUTES } from '../config/routes';
import T from '../components/common/T';

export default function FavoritesPage() {
  const archive = useArchive();
  const { favorites, clearFavorites } = useFavorites();
  const videos = favorites.map((id) => archive.index.videos[id]).filter(Boolean);
  useDocumentTitle('Favorites');
  return (
    <PageContainer title="Favorites" description="Saved on this device." actions={videos.length > 0 && <Button size="sm" icon={Trash2} onClick={() => { if (window.confirm('Remove all favorites?')) clearFavorites(); }}><T>Clear all</T></Button>}>
      {videos.length ? <VideoGrid videos={videos} /> : <EmptyState icon={Heart} title="No favorites yet" message="Tap the heart on any video to save it here." action={<Button to={ROUTES.videos}><T>Browse videos</T></Button>} />}
    </PageContainer>
  );
}
