import { Clock } from 'lucide-react';
import useT from '../../hooks/useT';
import { seekVideo } from '../../utils/timestamps';

// A time inside this video. Pressing it plays the video from there.
export default function TimeChip({ videoId, seconds, label }) {
  const t = useT();
  return (
    <button type="button" className="mm-time mm-jump" title={t('Play from this time')} onClick={() => seekVideo(videoId, seconds)}>
      <Clock size={12} aria-hidden="true" /><span dir="ltr">{label}</span>
    </button>
  );
}
