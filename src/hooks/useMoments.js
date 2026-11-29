import { useMemo } from 'react';
import useArchive from './useArchive';
import { buildMoments } from '../utils/moments';
export default function useMoments() {
  const archive = useArchive();
  return useMemo(() => buildMoments(archive), [archive]);
}
