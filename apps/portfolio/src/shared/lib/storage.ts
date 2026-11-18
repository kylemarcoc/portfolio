/** Reads a localStorage key, returning null when Web Storage is unavailable. */
export function readStorageItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Writes a localStorage key, ignoring errors when Web Storage is unavailable. */
export function writeStorageItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Keep the current session usable when local storage is unavailable.
  }
}
