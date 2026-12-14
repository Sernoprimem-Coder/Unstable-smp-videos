import { Home, Film, Users, GitBranch, BookOpen, UserRound, Clock, Map, Swords, Wrench, Heart, History, Download, Library } from 'lucide-react';
import { ROUTES } from './routes';

export const NAV_ITEMS = [
  { key: 'home', label: 'Home', to: ROUTES.home, icon: Home, end: true, mobile: true },
  { key: 'videos', label: 'Videos', to: ROUTES.videos, icon: Film, mobile: true },
  { key: 'collections', label: 'Video collections', to: ROUTES.collections, icon: Library, mobile: true },
  { key: 'arcs', label: 'Story arcs', to: ROUTES.arcs, icon: GitBranch, mobile: true },
  { key: 'wiki', label: 'Wiki', to: ROUTES.wiki, icon: BookOpen, mobile: true },
  { key: 'creators', label: 'Creators', to: ROUTES.creators, icon: Users },
  { key: 'characters', label: 'Characters', to: ROUTES.characters, icon: UserRound },
  { key: 'timeline', label: 'Timeline', to: ROUTES.timeline, icon: Clock },
  { key: 'moments', label: 'Moments', to: ROUTES.moments, icon: Swords },
  { key: 'mechanics', label: 'Mechanics', to: ROUTES.mechanics, icon: Wrench },
  { key: 'maps', label: 'Maps', to: ROUTES.maps, icon: Map },
  { key: 'favorites', label: 'Favorites', to: ROUTES.favorites, icon: Heart },
  { key: 'history', label: 'Watch history', to: ROUTES.history, icon: History },
  { key: 'settings', label: 'Install & settings', to: ROUTES.settings, icon: Download },
];
