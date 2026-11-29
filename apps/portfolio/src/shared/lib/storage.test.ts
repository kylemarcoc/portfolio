import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  readSessionStorageItem,
  readStorageItem,
  readValidatedStorageItem,
  removeSessionStorageItem,
  writeSessionStorageItem,
  writeStorageItem,
  writeValidatedStorageItem,
} from './storage';

const themeSchema = z.enum(['light', 'dark']);

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('storage helpers', () => {
  it('reads and writes localStorage values when storage is available', () => {
    writeStorageItem('portfolio-test-key', 'saved-value');
    expect(readStorageItem('portfolio-test-key')).toBe('saved-value');
  });

  it('validates stored values against a Zod schema before reading or writing', () => {
    expect(writeValidatedStorageItem('portfolio-theme', 'dark', themeSchema)).toBe(true);
    expect(readValidatedStorageItem('portfolio-theme', themeSchema)).toBe('dark');

    window.localStorage.setItem('portfolio-theme', 'sepia');
    expect(readValidatedStorageItem('portfolio-theme', themeSchema)).toBeNull();

    expect(
      writeValidatedStorageItem(
        'portfolio-theme',
        'sepia' as unknown as z.infer<typeof themeSchema>,
        themeSchema,
      ),
    ).toBe(false);
    expect(window.localStorage.getItem('portfolio-theme')).toBe('sepia');
  });

  it('reads, writes, and removes sessionStorage values when storage is available', () => {
    writeSessionStorageItem('portfolio-session-key', 'tab-value');
    expect(readSessionStorageItem('portfolio-session-key')).toBe('tab-value');
    removeSessionStorageItem('portfolio-session-key');
    expect(readSessionStorageItem('portfolio-session-key')).toBeNull();
  });

  it('returns null or false and suppresses write/remove errors when Web Storage throws access errors', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage is unavailable', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full', 'QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Storage is unavailable', 'SecurityError');
    });

    expect(readStorageItem('portfolio-test-key')).toBeNull();
    expect(readValidatedStorageItem('portfolio-theme', themeSchema)).toBeNull();
    expect(() => writeStorageItem('portfolio-test-key', 'value')).not.toThrow();
    expect(writeValidatedStorageItem('portfolio-theme', 'light', themeSchema)).toBe(false);
    expect(readSessionStorageItem('portfolio-session-key')).toBeNull();
    expect(() => writeSessionStorageItem('portfolio-session-key', 'value')).not.toThrow();
    expect(() => removeSessionStorageItem('portfolio-session-key')).not.toThrow();
  });

  it('rethrows unexpected non-storage errors instead of masking programming bugs', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new RangeError('Unexpected bug');
    });

    expect(() => readStorageItem('portfolio-test-key')).toThrow(RangeError);
    expect(() => readSessionStorageItem('portfolio-session-key')).toThrow(RangeError);
  });

  it('handles throwing window storage getters cleanly', () => {
    const localStorageDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    const sessionStorageDescriptor = Object.getOwnPropertyDescriptor(window, 'sessionStorage');

    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Blocked by sandbox', 'SecurityError');
      },
    });
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      get() {
        throw new DOMException('Blocked by sandbox', 'SecurityError');
      },
    });

    try {
      expect(readStorageItem('portfolio-test-key')).toBeNull();
      expect(() => writeStorageItem('portfolio-test-key', 'value')).not.toThrow();
      expect(readSessionStorageItem('portfolio-session-key')).toBeNull();
      expect(() => writeSessionStorageItem('portfolio-session-key', 'value')).not.toThrow();
      expect(() => removeSessionStorageItem('portfolio-session-key')).not.toThrow();
    } finally {
      if (localStorageDescriptor) {
        Object.defineProperty(window, 'localStorage', localStorageDescriptor);
      }
      if (sessionStorageDescriptor) {
        Object.defineProperty(window, 'sessionStorage', sessionStorageDescriptor);
      }
    }
  });
});
