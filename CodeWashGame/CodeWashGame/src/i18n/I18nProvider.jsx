import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { LANGUAGES, STORAGE_KEY, createTranslator, detectLanguage, languageList } from './i18n';
import { I18nContext } from './I18nContext';

const readStored = (storage) => {
  try {
    return storage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

/** Fournit la langue courante, la liste des langues et `t()` à tout le jeu. */
export function I18nProvider({
  children,
  storage = window.localStorage,
  preferred = window.navigator.languages ?? [],
  languages = LANGUAGES,
}) {
  const [language, setLanguageState] = useState(() =>
    detectLanguage({ stored: readStored(storage), preferred }, languages),
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback(
    (code) => {
      if (!languages[code]) return;
      try {
        storage.setItem(STORAGE_KEY, code);
      } catch {
        // Stockage plein ou interdit : la langue change quand même, pour cette session.
      }
      setLanguageState(code);
    },
    [languages, storage],
  );

  const value = useMemo(
    () => ({
      language,
      languages: languageList(languages),
      setLanguage,
      t: createTranslator(language, languages),
    }),
    [language, languages, setLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
