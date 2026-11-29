import { createContext } from 'react';
import { DEFAULT_LANGUAGE, createTranslator, languageList } from './i18n';

// Sans fournisseur (tests de composants isolés), le jeu parle anglais.
export const I18nContext = createContext({
  language: DEFAULT_LANGUAGE,
  languages: languageList(),
  setLanguage: () => {},
  t: createTranslator(DEFAULT_LANGUAGE),
});
