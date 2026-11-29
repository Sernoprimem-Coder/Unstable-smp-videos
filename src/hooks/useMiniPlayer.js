import { useContext } from 'react';
import { MiniPlayerContext } from '../context/MiniPlayerContext';
export default function useMiniPlayer() { return useContext(MiniPlayerContext); }
