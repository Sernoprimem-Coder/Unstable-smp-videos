import { useEffect } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import VideoPlayer from '../components/videos/VideoPlayer';
import VideoDetails from '../components/videos/VideoDetails';
import VideoSummary from '../components/videos/VideoSummary';
import StoryLine from '../components/videos/StoryLine';
import RelatedVideos from '../components/videos/RelatedVideos';
import CreatorPerspectives from '../components/videos/CreatorPerspectives';
import VideoMoments from '../components/videos/VideoMoments';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import useArchive from '../hooks/useArchive';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { ROUTES } from '../config/routes';
import T from '../components/common/T';
import VideoNotes from '../components/videos/VideoNotes';
import BestMoments from '../components/videos/BestMoments';
import VideoComments from '../components/videos/VideoComments';
import useMiniPlayer from '../hooks/useMiniPlayer';

export default function VideoPage() {
  const { videoId } = useParams();
  const archive = useArchive();
  const { state, search } = useLocation();
  const play = !!state?.autoplay || new URLSearchParams(search).get('play') === '1'; // a notification opens the video with ?play=1
  const mini = useMiniPlayer();
  const video = archive.index.videos[videoId];
  useDocumentTitle(video?.title || 'Video not found');
  // Opening a video counts as acting on its notification: it is not brought back after a restart.
  useEffect(() => { navigator.serviceWorker?.controller?.postMessage({ type: 'ACTED', id: videoId }); }, [videoId]);
  if (!video) return <PageContainer><EmptyState title="Video not found" message="This video isn't in the archive." action={<Button to={ROUTES.videos}><T>Browse videos</T></Button>} /></PageContainer>;
  return (
    <PageContainer>
      <div className="stack">
        {mini.video?.id === video.id
          ? <div className="player"><div className="mini-hint"><p><T>Playing in the mini player.</T></p><Button onClick={mini.closeMini}><T>Bring it back here</T></Button></div></div>
          : <VideoPlayer key={`${video.id}-${state?.start ?? ''}`} video={video} autoplay={play} start={state?.start ?? null} seekable />}
        <VideoDetails video={video} />
        <VideoComments video={video} />
      </div>
      <StoryLine video={video} />
      <div className="section"><VideoSummary video={video} /></div>
      <div className="section"><VideoNotes video={video} /></div>
      <div className="section"><BestMoments video={video} /></div>
      <VideoMoments video={video} />
      <CreatorPerspectives video={video} />
      <RelatedVideos video={video} />
    </PageContainer>
  );
}
