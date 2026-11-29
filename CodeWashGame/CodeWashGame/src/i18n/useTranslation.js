import { useContext } from 'react';
import { I18nContext } from './I18nContext';

/** `const { t, language, languages, setLanguage } = useTranslation();` */
export function useTranslation() {
  return useContext(I18nContext);
}
