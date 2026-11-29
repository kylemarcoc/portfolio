import type { z } from 'zod';

function isStorageAccessError(error: unknown): boolean {
  return error instanceof DOMException || error instanceof TypeError;
}

function tryWriteLocalStorageItem(key: string, value: string): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (error) {
    if (isStorageAccessError(error)) {
      return false;
    }
    throw error;
  }
}

/** Reads a localStorage key, returning null when Web Storage is unavailable. */
export function readStorageItem(key: string): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    if (isStorageAccessError(error)) {
      return null;
    }
    throw error;
  }
}

/** Writes a localStorage key, ignoring storage access errors when Web Storage is unavailable. */
export function writeStorageItem(key: string, value: string): void {
  tryWriteLocalStorageItem(key, value);
}

/** Reads and validates a localStorage value against a Zod schema, returning null on missing or invalid data. */
export function readValidatedStorageItem<T>(key: string, schema: z.ZodType<T>): T | null {
  const rawValue = readStorageItem(key);
  if (rawValue === null) {
    return null;
  }

  const parsed = schema.safeParse(rawValue);
  return parsed.success ? parsed.data : null;
}

/** Validates and writes a value to localStorage, returning false when validation or storage access fails. */
export function writeValidatedStorageItem<T>(key: string, value: T, schema: z.ZodType<T>): boolean {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    return false;
  }

  const serialized = typeof parsed.data === 'string' ? parsed.data : JSON.stringify(parsed.data);
  return tryWriteLocalStorageItem(key, serialized);
}

/** Reads a sessionStorage key, returning null when Web Storage is unavailable. */
export function readSessionStorageItem(key: string): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.sessionStorage.getItem(key);
  } catch (error) {
    if (isStorageAccessError(error)) {
      return null;
    }
    throw error;
  }
}

/** Writes a sessionStorage key, ignoring storage access errors when Web Storage is unavailable. */
export function writeSessionStorageItem(key: string, value: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.sessionStorage.setItem(key, value);
  } catch (error) {
    if (!isStorageAccessError(error)) {
      throw error;
    }
  }
}

/** Removes a sessionStorage key, ignoring storage access errors when Web Storage is unavailable. */
export function removeSessionStorageItem(key: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.sessionStorage.removeItem(key);
  } catch (error) {
    if (!isStorageAccessError(error)) {
      throw error;
    }
  }
}
