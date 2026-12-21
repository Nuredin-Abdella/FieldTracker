import { useContext } from 'react';
import { LanguageContext } from '../context/LanguageContext';
import { DEFAULT_LANGUAGE, translate } from '../i18n';

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      language: DEFAULT_LANGUAGE,
      setLanguage: () => {},
      t: (key, vars) => translate(DEFAULT_LANGUAGE, key, vars),
    };
  }
  return context;
}
