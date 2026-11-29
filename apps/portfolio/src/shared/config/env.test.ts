import { describe, expect, it } from 'vitest';
import { parsePublicEnv, publicEnv } from './env';

describe('publicEnv configuration', () => {
  it('exposes the validated Vite base URL with leading and trailing slashes', () => {
    expect(publicEnv.BASE_URL.startsWith('/')).toBe(true);
    expect(publicEnv.BASE_URL.endsWith('/')).toBe(true);
    expect(publicEnv.BASE_URL).toBe(parsePublicEnv(import.meta.env).BASE_URL);
  });

  it('normalizes valid root and subpath base URLs', () => {
    expect(parsePublicEnv({ BASE_URL: '/' })).toEqual({ BASE_URL: '/' });
    expect(parsePublicEnv({ BASE_URL: '/portfolio' })).toEqual({ BASE_URL: '/portfolio/' });
    expect(parsePublicEnv({ BASE_URL: '/portfolio/' })).toEqual({ BASE_URL: '/portfolio/' });
  });

  it('throws a descriptive error with cause when BASE_URL is missing or relative', () => {
    for (const invalidEnv of [null, {}, { BASE_URL: '' }, { BASE_URL: 'portfolio/' }]) {
      expect(() => parsePublicEnv(invalidEnv)).toThrowError(
        expect.objectContaining({
          message: 'Invalid public client environment configuration',
          cause: expect.anything(),
        }),
      );
    }
  });
});
