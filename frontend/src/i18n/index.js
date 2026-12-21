import en from './en';
import om from './om';
import am from './am';

export const DEFAULT_LANGUAGE = 'en';
export const LANGUAGE_STORAGE_KEY = 'fieldtracks_language';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', shortLabel: 'EN' },
  { code: 'om', label: 'Afaan Oromoo', shortLabel: 'OM' },
  { code: 'am', label: 'አማርኛ', shortLabel: 'AM' },
];

export const TRANSLATIONS = { en, om, am };

export function getSavedLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && TRANSLATIONS[saved]) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_LANGUAGE;
}

export function translate(lang, key, vars = {}) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS[DEFAULT_LANGUAGE];
  let template = dict[key] ?? TRANSLATIONS[DEFAULT_LANGUAGE][key] ?? key;

  if (vars && typeof vars === 'object') {
    for (const [varKey, value] of Object.entries(vars)) {
      template = template.replace(new RegExp(`\\{${varKey}\\}`, 'g'), String(value));
    }
  }
  return template;
}
