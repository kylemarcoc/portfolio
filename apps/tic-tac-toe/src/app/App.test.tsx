import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import i18n, { LANGUAGE_STORAGE_KEY } from './i18n';
import { AppProviders } from './providers/AppProviders';

beforeEach(() => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY', '');
});

afterEach(async () => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState({}, '', '/portfolio/tic-tac-toe/');
  document.documentElement.classList.remove('dark');
  delete document.documentElement.dataset.uiTheme;
  document.documentElement.lang = 'en';
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await i18n.changeLanguage('en');
});

describe('Tic Tac Toe standalone app', () => {
  it('renders localized English and Filipino copy with accessible theme, language, and portfolio controls', async () => {
    window.history.replaceState({}, '', '/portfolio/tic-tac-toe/');
    window.localStorage.setItem('portfolio-theme', 'light');
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    const header = screen.getByRole('banner');
    const main = screen.getByRole('main');
    expect(main.contains(header)).toBe(false);
    expect(screen.getByRole('link', { name: 'Skip to main content' }).getAttribute('href')).toBe(
      '#main-content',
    );
    expect(
      within(header).getByRole('link', { name: 'Back to Portfolio' }).getAttribute('href'),
    ).toBe('/portfolio/');

    expect(screen.getByText('Realtime Demo')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Tic Tac Toe' })).toBeTruthy();
    expect(screen.getByText('Online room · Supabase Realtime')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Create online room' })).toBeTruthy();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Technologies powering this page' }),
    ).toBeTruthy();
    expect(screen.getByText('React 19 & TypeScript')).toBeTruthy();
    expect(screen.getByText('Supabase Realtime')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Single player' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Online' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Multiplayer' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Public' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Private (invite-only)' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Available rooms' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Join room' })).toBeTruthy();
    expect(screen.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();

    const toggle = within(header).getByRole('button', { name: 'Switch to dark mode' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggle);

    expect(document.documentElement.dataset.uiTheme).toBe('dark');
    expect(window.localStorage.getItem('portfolio-theme')).toBe('dark');
    expect(
      screen.getByRole('button', { name: 'Switch to light mode' }).getAttribute('aria-pressed'),
    ).toBe('true');

    fireEvent.change(within(header).getByRole('combobox', { name: 'Language' }), {
      target: { value: 'fil' },
    });

    expect(
      await within(header).findByRole('button', { name: 'Lumipat sa maliwanag na mode' }),
    ).toBeTruthy();
    expect(document.documentElement.lang).toBe('fil');
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('fil');
    expect(screen.getByText('Realtime na Demo')).toBeTruthy();
    expect(screen.getByText('Online na silid · Supabase Realtime')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Gumawa ng online room' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pampubliko' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pribado (invite lang)' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Mga bukas na room' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sumali sa room' })).toBeTruthy();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Mga teknolohiyang ginagamit sa pahinang ito',
      }),
    ).toBeTruthy();
    expect(screen.getByText('React 19 at TypeScript')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Isang manlalaro' })).toBeTruthy();
    expect(screen.queryByRole('grid', { name: 'Board ng Tic Tac Toe' })).toBeNull();
  });

  it('stages invite room join when opened with a ?room= URL parameter and preserves unrelated params when cleared', () => {
    window.history.replaceState({}, '', '/portfolio/tic-tac-toe/?utm_source=test&room=k7m9p2');
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    expect(screen.getByText('Online room · Supabase Realtime')).toBeTruthy();
    expect(screen.getByText('Room K7M9P2')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Join room' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: /Your online profile/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Create online room' })).toBeNull();
    expect(screen.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();

    // Switching to Single player clears ?room= while preserving unrelated query parameters.
    fireEvent.click(screen.getByRole('button', { name: 'Single player' }));
    const params = new URLSearchParams(window.location.search);
    expect(params.get('room')).toBeNull();
    expect(params.get('utm_source')).toBe('test');
  });
});
