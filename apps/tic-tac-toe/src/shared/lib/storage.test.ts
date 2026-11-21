import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  readSessionStorageItem,
  readStorageItem,
  removeSessionStorageItem,
  writeSessionStorageItem,
  writeStorageItem,
} from './storage';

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

  it('reads, writes, and removes sessionStorage values when storage is available', () => {
    writeSessionStorageItem('portfolio-session-key', 'tab-value');
    expect(readSessionStorageItem('portfolio-session-key')).toBe('tab-value');
    removeSessionStorageItem('portfolio-session-key');
    expect(readSessionStorageItem('portfolio-session-key')).toBeNull();
  });

  it('returns null and suppresses write/remove errors when Web Storage throws', () => {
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
    expect(() => writeStorageItem('portfolio-test-key', 'value')).not.toThrow();
    expect(readSessionStorageItem('portfolio-session-key')).toBeNull();
    expect(() => writeSessionStorageItem('portfolio-session-key', 'value')).not.toThrow();
    expect(() => removeSessionStorageItem('portfolio-session-key')).not.toThrow();
  });
});
