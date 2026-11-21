import { act, cleanup, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import i18n from '@/app/i18n';
import NotFoundPage from './NotFoundPage';

afterEach(async () => {
  cleanup();
  document.title = '';
  await i18n.changeLanguage('en');
});

describe('NotFoundPage', () => {
  it('renders localized 404 heading, description, home link, and document title', async () => {
    render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <NotFoundPage />
        </MemoryRouter>
      </I18nextProvider>,
    );

    expect(document.title).toBe('Page not found - Kyle Marco Cabiling');
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeTruthy();
    expect(screen.getByText('The page you requested does not exist.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Go home' }).getAttribute('href')).toBe('/');

    await act(async () => {
      await i18n.changeLanguage('fil');
    });
    expect(document.title).toBe('Hindi makita ang pahina - Kyle Marco Cabiling');
    expect(screen.getByRole('heading', { level: 1, name: 'Hindi makita ang pahina' })).toBeTruthy();
    expect(screen.getByText('Wala ang pahinang hiniling mo.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Bumalik sa home' }).getAttribute('href')).toBe('/');
  });
});
