import { describe, expect, it } from 'vitest';
import { getIntlLocale, normalizeLanguage, supportedLanguageSchema } from './language';

describe('language helpers', () => {
  it('validates canonical supported language codes with Zod', () => {
    expect(supportedLanguageSchema.safeParse('en')).toEqual({ success: true, data: 'en' });
    expect(supportedLanguageSchema.safeParse('fil')).toEqual({ success: true, data: 'fil' });
    expect(supportedLanguageSchema.safeParse('en-US').success).toBe(false);
    expect(supportedLanguageSchema.safeParse('es').success).toBe(false);
    expect(supportedLanguageSchema.safeParse(null).success).toBe(false);
  });

  it('normalizes Filipino tags to fil and all other values to en', () => {
    expect(normalizeLanguage('fil')).toBe('fil');
    expect(normalizeLanguage('fil-PH')).toBe('fil');
    expect(normalizeLanguage('FIL')).toBe('fil');
    expect(normalizeLanguage('FIL-ph')).toBe('fil');
    expect(normalizeLanguage('en')).toBe('en');
    expect(normalizeLanguage('en-US')).toBe('en');
    expect(normalizeLanguage('EN-us')).toBe('en');
    expect(normalizeLanguage(undefined)).toBe('en');
    expect(normalizeLanguage(null)).toBe('en');
  });

  it('maps supported languages to Philippine Intl locales', () => {
    expect(getIntlLocale('fil')).toBe('fil-PH');
    expect(getIntlLocale('fil-PH')).toBe('fil-PH');
    expect(getIntlLocale('en')).toBe('en-PH');
    expect(getIntlLocale(undefined)).toBe('en-PH');
  });
});
