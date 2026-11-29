import { useContext } from 'react';
import { WatchHistoryContext } from '../context/WatchHistoryContext';
export default function useWatchHistory() { return useContext(WatchHistoryContext); }
