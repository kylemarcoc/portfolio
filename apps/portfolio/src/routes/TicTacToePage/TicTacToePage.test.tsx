import { act, cleanup, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/app/i18n';
import TicTacToePage from './TicTacToePage';

beforeEach(() => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY', '');
});

afterEach(async () => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllEnvs();
  await i18n.changeLanguage('en');
});

describe('TicTacToePage', () => {
  it('renders localized English and Filipino copy for online-only pre-room Tic Tac Toe', async () => {
    render(
      <I18nextProvider i18n={i18n}>
        <TicTacToePage />
      </I18nextProvider>,
    );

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
    expect(
      screen.queryByRole('textbox', { name: 'Join with room code or invite link' }),
    ).toBeNull();
    expect(screen.getByRole('button', { name: 'Public' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Private (invite-only)' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Available rooms' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Join room' })).toBeTruthy();
    expect(screen.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();

    await act(async () => {
      await i18n.changeLanguage('fil');
    });

    expect(screen.getByText('Realtime na Demo')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Tic Tac Toe' })).toBeTruthy();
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
    expect(screen.getByRole('button', { name: 'Online' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Dalawang manlalaro' })).toBeNull();
    expect(screen.queryByRole('grid', { name: 'Board ng Tic Tac Toe' })).toBeNull();
  });

  it('shows join room and player profile editor before joining when opened with a ?room= URL parameter', () => {
    render(
      <MemoryRouter initialEntries={['/tic-tac-toe?room=k7m9p2']}>
        <I18nextProvider i18n={i18n}>
          <TicTacToePage />
        </I18nextProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('Online room · Supabase Realtime')).toBeTruthy();
    expect(screen.getByText('Room K7M9P2')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Join room' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: /Your online profile/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Create online room' })).toBeNull();
    expect(screen.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();
  });
});
