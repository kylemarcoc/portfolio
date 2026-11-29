import { z } from 'zod';

export const supportedLanguageSchema = z.enum(['en', 'fil']);

export type SupportedLanguage = z.infer<typeof supportedLanguageSchema>;

/** Normalizes any i18next or stored language tag to a supported portfolio language. */
export function normalizeLanguage(language?: string | null): SupportedLanguage {
  return language?.toLowerCase().startsWith('fil') ? 'fil' : 'en';
}

/** Maps a language tag to the Intl locale used for portfolio date formatting. */
export function getIntlLocale(language?: string | null): 'en-PH' | 'fil-PH' {
  return normalizeLanguage(language) === 'fil' ? 'fil-PH' : 'en-PH';
}
