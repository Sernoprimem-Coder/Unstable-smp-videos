import PageContainer from '../components/layout/PageContainer';
import Hero from '../components/home/Hero';
import YourProgress from '../components/home/YourProgress';
import FeaturedEpisode from '../components/home/FeaturedEpisode';
import ArchiveStats from '../components/home/ArchiveStats';
import ChoosePerspective from '../components/home/ChoosePerspective';
import ContinueWatching from '../components/home/ContinueWatching';
import WatchNext from '../components/home/WatchNext';
import RecentUploads from '../components/home/RecentUploads';
import FeaturedArcs from '../components/home/FeaturedArcs';
import InstallPromo from '../components/pwa/InstallPromo';
import Reveal from '../components/common/Reveal';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';

// Order: what a returning viewer wants first (resume), then what is new, then browsing.
export default function HomePage() {
  const { stats } = useArchive();
  useDocumentTitle('');
  return (
    <PageContainer>
      <InstallPromo />
      <Hero videoCount={stats.videos} latestUpload={stats.latestUpload} />
      <ContinueWatching />
      <WatchNext />
      <Reveal className="section"><FeaturedEpisode /></Reveal>
      <Reveal className="section"><YourProgress /></Reveal>
      <Reveal className="section"><ArchiveStats /></Reveal>
      <Reveal className="section"><ChoosePerspective /></Reveal>
      <Reveal className="section"><RecentUploads /></Reveal>
      <Reveal className="section"><FeaturedArcs /></Reveal>
    </PageContainer>
  );
}
