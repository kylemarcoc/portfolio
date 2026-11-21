import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { readStorageItem, writeStorageItem } from '@/shared/lib/storage';
import { ThemeContext } from './themeContext';

type Theme = 'light' | 'dark';

type ThemePreference = {
  theme: Theme;
  manualOverride: boolean;
};

const THEME_STORAGE_KEY = 'portfolio-theme';
const COLOR_SCHEME_QUERY = '(prefers-color-scheme: dark)';

function getSystemTheme(): Theme {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(COLOR_SCHEME_QUERY).matches
    ? 'dark'
    : 'light';
}

function getInitialTheme(): ThemePreference {
  const savedTheme = readStorageItem(THEME_STORAGE_KEY);
  if (savedTheme === 'light' || savedTheme === 'dark') {
    return { theme: savedTheme, manualOverride: true };
  }

  return { theme: getSystemTheme(), manualOverride: false };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(getInitialTheme);
  const { theme, manualOverride } = preference;
  const isDark = theme === 'dark';

  useEffect(() => {
    if (manualOverride || typeof window.matchMedia !== 'function') {
      return;
    }

    const systemTheme = window.matchMedia(COLOR_SCHEME_QUERY);
    const syncSystemTheme = () => {
      setPreference({ theme: systemTheme.matches ? 'dark' : 'light', manualOverride: false });
    };

    systemTheme.addEventListener('change', syncSystemTheme);
    return () => systemTheme.removeEventListener('change', syncSystemTheme);
  }, [manualOverride]);

  useLayoutEffect(() => {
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
    const nextTheme = isDark ? 'light' : 'dark';
    setPreference({ theme: nextTheme, manualOverride: true });
    writeStorageItem(THEME_STORAGE_KEY, nextTheme);
  }, [isDark]);

  const value = useMemo(() => ({ isDark, toggleTheme }), [isDark, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
