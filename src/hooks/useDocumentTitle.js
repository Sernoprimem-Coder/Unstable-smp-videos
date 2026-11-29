import { useEffect } from 'react';
import { APP_CONFIG } from '../app/AppConfig';
import useT from './useT';

export default function useDocumentTitle(title) {
  const t = useT();
  useEffect(() => {
    document.title = title ? `${t(title)} | ${APP_CONFIG.name}` : APP_CONFIG.name;
  }, [title, t]);
}
