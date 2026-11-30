export type SupportedLanguage = 'en' | 'fil';

/** Normalizes any i18next or stored language tag to a supported language. */
export function normalizeLanguage(language?: string | null): SupportedLanguage {
  return language?.toLowerCase().startsWith('fil') ? 'fil' : 'en';
}
