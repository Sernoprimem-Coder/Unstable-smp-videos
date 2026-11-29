import { createContext, useCallback, useMemo, useState } from 'react';

export const MiniPlayerContext = createContext({ video: null, openMini: () => {}, closeMini: () => {} });

// One mini player for the whole app. It lives outside the routes, so the video keeps playing while you browse.
export function MiniPlayerProvider({ children }) {
  const [video, setVideo] = useState(null);
  const openMini = useCallback((v) => setVideo(v), []);
  const closeMini = useCallback(() => setVideo(null), []);
  const value = useMemo(() => ({ video, openMini, closeMini }), [video, openMini, closeMini]);
  return <MiniPlayerContext.Provider value={value}>{children}</MiniPlayerContext.Provider>;
}
