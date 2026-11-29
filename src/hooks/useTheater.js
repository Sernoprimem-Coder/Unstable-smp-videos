import { useContext } from 'react';
import { TheaterContext } from '../context/TheaterContext';
export default function useTheater() { return useContext(TheaterContext); }
