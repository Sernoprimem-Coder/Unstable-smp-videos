import { useContext } from 'react';
import { PwaContext } from '../context/PwaContext';
export default function usePwa() { return useContext(PwaContext); }
