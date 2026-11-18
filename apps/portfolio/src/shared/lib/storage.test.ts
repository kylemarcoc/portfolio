import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStorageItem, writeStorageItem } from './storage';

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('storage helpers', () => {
  it('reads and writes localStorage values when storage is available', () => {
    writeStorageItem('portfolio-test-key', 'saved-value');
    expect(readStorageItem('portfolio-test-key')).toBe('saved-value');
  });

  it('returns null and suppresses write errors when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage is unavailable', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full', 'QuotaExceededError');
    });

    expect(readStorageItem('portfolio-test-key')).toBeNull();
    expect(() => writeStorageItem('portfolio-test-key', 'value')).not.toThrow();
  });
});
