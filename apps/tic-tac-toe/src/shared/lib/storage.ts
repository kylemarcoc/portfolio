function isStorageAccessError(error: unknown): boolean {
  return error instanceof DOMException || error instanceof TypeError;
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
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    if (!isStorageAccessError(error)) {
      throw error;
    }
  }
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
