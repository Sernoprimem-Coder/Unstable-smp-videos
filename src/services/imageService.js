import { thumbnailUrls } from './youtubeService';
import { FALLBACK_THUMBNAIL } from '../config/environment';

export function getThumbnailCandidates(video) {
  return [video.thumbnail, ...thumbnailUrls(video.id)].filter(Boolean);
}
export { FALLBACK_THUMBNAIL };
