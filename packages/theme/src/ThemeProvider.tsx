import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { ThemeContext } from './themeContext';

export type Theme = 'light' | 'dark';

export type ThemeProviderProps = {
  children: ReactNode;
  storageKey?: string;
};

const DEFAULT_THEME_STORAGE_KEY = 'portfolio-theme';
const COLOR_SCHEME_QUERY = '(prefers-color-scheme: dark)';

function isStorageAccessError(error: unknown): boolean {
  return error instanceof DOMException || error instanceof TypeError;
}

function readThemePreference(storageKey: string): Theme | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const saved = window.localStorage.getItem(storageKey);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch (error) {
    if (isStorageAccessError(error)) {
      return null;
    }
    throw error;
  }
}

function writeThemePreference(storageKey: string, theme: Theme): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(storageKey, theme);
  } catch (error) {
    if (!isStorageAccessError(error)) {
      throw error;
    }
  }
}

function getSystemTheme(): Theme {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(COLOR_SCHEME_QUERY).matches
    ? 'dark'
    : 'light';
}

function subscribeSystemTheme(onStoreChange: () => void) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }

  const systemTheme = window.matchMedia(COLOR_SCHEME_QUERY);
  systemTheme.addEventListener('change', onStoreChange);
  return () => systemTheme.removeEventListener('change', onStoreChange);
}

/** Manages light/dark theme tokens (`data-ui-theme`, `.dark`, and `meta[name="theme-color"]`). */
export function ThemeProvider({
  children,
  storageKey = DEFAULT_THEME_STORAGE_KEY,
}: ThemeProviderProps) {
  const [manualTheme, setManualTheme] = useState<Theme | null>(() =>
    readThemePreference(storageKey),
  );
  const subscribe = useCallback(
    (onStoreChange: () => void) =>
      manualTheme !== null ? () => {} : subscribeSystemTheme(onStoreChange),
    [manualTheme],
  );
  const systemTheme = useSyncExternalStore(subscribe, getSystemTheme, () => 'light');
  const theme = manualTheme ?? systemTheme;
  const isDark = theme === 'dark';
  const themeRef = useRef(theme);

  useLayoutEffect(() => {
    themeRef.current = theme;
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.dataset.uiTheme = theme;
    const canvasColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--ui-surface-canvas')
      .trim();
    if (canvasColor) {
      document
        .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
        ?.setAttribute('content', canvasColor);
    }
  }, [isDark, theme]);

  const toggleTheme = useCallback(() => {
    const nextTheme: Theme = themeRef.current === 'dark' ? 'light' : 'dark';
    setManualTheme(nextTheme);
    writeThemePreference(storageKey, nextTheme);
  }, [storageKey]);

  const value = useMemo(() => ({ isDark, toggleTheme }), [isDark, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
