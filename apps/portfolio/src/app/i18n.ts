import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { normalizeLanguage, type SupportedLanguage } from '@/shared/lib/language';
import { readStorageItem, writeStorageItem } from '@/shared/lib/storage';
import { en } from './locales/en';
import { fil } from './locales/fil';

export const resources = { en, fil } as const;
export const LANGUAGE_STORAGE_KEY = 'portfolio-language';

function getInitialLanguage(): SupportedLanguage {
  const savedLanguage = readStorageItem(LANGUAGE_STORAGE_KEY);
  return savedLanguage === 'fil' ? 'fil' : 'en';
}

function syncDocumentLanguage(language: string) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalizeLanguage(language);
  }
}

export function persistLanguage(language: string) {
  writeStorageItem(LANGUAGE_STORAGE_KEY, normalizeLanguage(language));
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
