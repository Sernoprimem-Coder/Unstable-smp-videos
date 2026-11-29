import { useContext } from 'react';
import { ArchiveContext } from '../context/ArchiveContext';
export default function useArchive() { return useContext(ArchiveContext); }
