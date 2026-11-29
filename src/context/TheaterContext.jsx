import { createContext, useCallback, useMemo, useState } from 'react';
import TheaterModal from '../components/videos/TheaterModal';

export const TheaterContext = createContext({ openTheater: () => {}, closeTheater: () => {} });

// One theater for the whole app: any video card can open it and the video keeps playing while you browse behind it.
export function TheaterProvider({ children }) {
  const [video, setVideo] = useState(null);
  const openTheater = useCallback((v) => setVideo(v), []);
  const closeTheater = useCallback(() => setVideo(null), []);
  const value = useMemo(() => ({ openTheater, closeTheater, video }), [openTheater, closeTheater, video]);
  return (
    <TheaterContext.Provider value={value}>
      {children}
      {video && <TheaterModal video={video} onClose={closeTheater} onChange={setVideo} />}
    </TheaterContext.Provider>
  );
}
