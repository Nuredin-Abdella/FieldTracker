import React, { createContext, useState, useEffect, useCallback } from 'react';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  TRANSLATIONS,
  getSavedLanguage,
  translate,
} from '../i18n';

export const LanguageContext = createContext({
  language: DEFAULT_LANGUAGE,
  setLanguage: () => {},
  t: (key, vars) => translate(DEFAULT_LANGUAGE, key, vars),
});

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => getSavedLanguage());

  const setLanguage = useCallback((nextLang) => {
    const validLang = TRANSLATIONS[nextLang] ? nextLang : DEFAULT_LANGUAGE;
    setLanguageState(validLang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, validLang);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const t = useCallback(
    (key, vars) => translate(language, key, vars),
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}
