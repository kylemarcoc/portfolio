import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { en } from './locales/en';
import { fil } from './locales/fil';

export const resources = { en, fil } as const;
export const LANGUAGE_STORAGE_KEY = 'portfolio-language';

type SupportedLanguage = keyof typeof resources;

function normalizeLanguage(language?: string | null): SupportedLanguage {
  return language?.startsWith('fil') ? 'fil' : 'en';
}

function getInitialLanguage(): SupportedLanguage {
  try {
    const savedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (savedLanguage === 'en' || savedLanguage === 'fil') {
      return savedLanguage;
    }
  } catch {
    // Fall back to English when local storage is unavailable.
  }

  return 'en';
}

function syncDocumentLanguage(language: string) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalizeLanguage(language);
  }
}

export function persistLanguage(language: string) {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalizeLanguage(language));
  } catch {
    // Keep the current session usable when local storage is unavailable.
  }
}

const initialLanguage = getInitialLanguage();

i18n.on('languageChanged', syncDocumentLanguage);

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

syncDocumentLanguage(i18n.resolvedLanguage ?? i18n.language ?? initialLanguage);

export default i18n;
