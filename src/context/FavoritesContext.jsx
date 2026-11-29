import { createContext, useCallback, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { APP_CONFIG } from '../app/AppConfig';

export const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useLocalStorage(APP_CONFIG.storageKeys.favorites, []);
  const toggleFavorite = useCallback((id) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [id, ...f])), [setFavorites]);
  const clearFavorites = useCallback(() => setFavorites([]), [setFavorites]);
  const value = useMemo(() => ({
    favorites, toggleFavorite, clearFavorites, isFavorite: (id) => favorites.includes(id),
  }), [favorites, toggleFavorite, clearFavorites]);
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}
