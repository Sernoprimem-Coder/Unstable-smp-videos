import { useCallback } from 'react';
import useSettings from './useSettings';
import { AR } from '../i18n/ar';

// t('English text') -> translated text when the language is Arabic, otherwise unchanged.
export default function useT() {
  const { language } = useSettings();
  return useCallback((s) => (language === 'ar' && AR[s]) || s, [language]);
}
