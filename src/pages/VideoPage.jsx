import { useEffect, useState } from 'react';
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
import { SEEK_EVENT } from '../utils/timestamps';

export default function VideoPage() {
  const { videoId } = useParams();
  const archive = useArchive();
  const { state } = useLocation();
  const mini = useMiniPlayer();
  const video = archive.index.videos[videoId];
  useDocumentTitle(video?.title || 'Video not found');
  // A time was pressed while this video is in the mini player: bring it back to the page at that time.
  const [back, setBack] = useState(null);
  const inMini = !!video && mini.video?.id === video.id;
  const { closeMini } = mini;
  useEffect(() => {
    if (!inMini) return undefined;
    const onSeek = (e) => { if (e.detail.videoId === videoId) { setBack({ id: videoId, at: e.detail.seconds }); closeMini(); window.scrollTo({ top: 0 }); } };
    window.addEventListener(SEEK_EVENT, onSeek);
    return () => window.removeEventListener(SEEK_EVENT, onSeek);
  }, [inMini, videoId, closeMini]);
  const jumped = back?.id === videoId ? back.at : null;
  if (!video) return <PageContainer><EmptyState title="Video not found" message="This video isn't in the archive." action={<Button to={ROUTES.videos}><T>Browse videos</T></Button>} /></PageContainer>;
  return (
    <PageContainer>
      <div className="stack">
        {inMini
          ? <div className="player"><div className="mini-hint"><p><T>Playing in the mini player.</T></p><Button onClick={mini.closeMini}><T>Bring it back here</T></Button></div></div>
          : <VideoPlayer key={`${video.id}-${state?.start ?? ''}-${jumped ?? ''}`} video={video} seekable autoplay={jumped != null || !!state?.autoplay} start={jumped ?? state?.start ?? null} />}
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
