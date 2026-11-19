import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import i18n, { LANGUAGE_STORAGE_KEY } from './i18n';
import { AppProviders } from './providers/AppProviders';

afterEach(async () => {
  cleanup();
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
  document.documentElement.classList.remove('dark');
  delete document.documentElement.dataset.uiTheme;
  document.documentElement.lang = 'en';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  await i18n.changeLanguage('en');
});

describe('App shared UI integration', () => {
  it('respects reduced motion when the profile home link scrolls to the top', () => {
    window.history.replaceState({}, '', import.meta.env.BASE_URL);
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) =>
        Object.assign(new EventTarget(), {
          matches: query === '(prefers-reduced-motion: reduce)',
        }),
      ),
    );
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    fireEvent.click(
      within(screen.getByRole('banner')).getByRole('link', { name: 'Kyle Marco Cabiling, home' }),
    );

    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, behavior: 'auto' });
  });

  it('keeps the theme control accessible, translated, and persistent', async () => {
    window.history.replaceState({}, '', import.meta.env.BASE_URL);
    window.localStorage.setItem('portfolio-theme', 'light');
    await i18n.changeLanguage('en');
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    const header = screen.getByRole('banner');
    const main = screen.getByRole('main');
    const page = screen.getByRole('region', { name: 'About me' });
    const footer = screen.getByRole('contentinfo');
    expect(main.contains(page)).toBe(true);
    expect(main.contains(header)).toBe(false);
    expect(main.contains(footer)).toBe(false);
    expect(screen.getByRole('link', { name: 'Skip to main content' }).getAttribute('href')).toBe(
      '#main-content',
    );
    const homeLink = within(header).getByRole('link', { name: 'Kyle Marco Cabiling, home' });
    expect(homeLink.getAttribute('href')).toBe(import.meta.env.BASE_URL);
    expect(within(header).queryByRole('navigation')).toBeNull();
    expect(within(header).getAllByRole('link')).toHaveLength(1);
    expect(within(footer).queryByRole('link', { name: 'Back to top' })).toBeNull();
    expect(
      within(footer)
        .getByRole('link', { name: 'Realtime Demo · Tic Tac Toe' })
        .getAttribute('href'),
    ).toBe(`${import.meta.env.BASE_URL}tic-tac-toe`);
    expect(within(footer).getByText('Powered By')).toBeTruthy();
    expect(within(footer).getByText(/Kyle Marco Cabiling/)).toBeTruthy();
    for (const tech of ['React', 'React Hook Form', 'TypeScript', 'Vite', 'Tailwind CSS']) {
      expect(within(footer).getByText(tech)).toBeTruthy();
    }

    const toggle = within(header).getByRole('button', { name: 'Switch to dark mode' });
    toggle.focus();
    expect(document.activeElement).toBe(toggle);
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggle);

    expect(document.documentElement.dataset.uiTheme).toBe('dark');
    expect(window.localStorage.getItem('portfolio-theme')).toBe('dark');
    expect(
      screen.getByRole('button', { name: 'Switch to light mode' }).getAttribute('aria-pressed'),
    ).toBe('true');

    fireEvent.change(screen.getByRole('combobox', { name: 'Language' }), {
      target: { value: 'fil' },
    });
    expect(
      await screen.findByRole('button', { name: 'Lumipat sa maliwanag na mode' }),
    ).toBeTruthy();
    expect(document.documentElement.lang).toBe('fil');
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('fil');
    expect(within(footer).getByText('Pinapagana ng')).toBeTruthy();
    expect(
      within(footer).getByRole('link', { name: 'Realtime na Demo · Tic Tac Toe' }),
    ).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'View selected work' })).toBeNull();
  });

  it('keeps the name and global controls on the 404 page and when returning home', async () => {
    window.history.replaceState({}, '', `${import.meta.env.BASE_URL}missing-page`);
    window.localStorage.setItem('portfolio-theme', 'light');
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    const header = screen.getByRole('banner');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main').contains(header)).toBe(false);
    const homeLink = within(header).getByRole('link', { name: 'Kyle Marco Cabiling, home' });
    homeLink.focus();
    expect(document.activeElement).toBe(homeLink);
    expect(within(header).queryByRole('navigation')).toBeNull();
    expect(within(header).getAllByRole('link')).toHaveLength(1);

    fireEvent.click(within(header).getByRole('button', { name: 'Switch to dark mode' }));
    expect(document.documentElement.dataset.uiTheme).toBe('dark');
    fireEvent.change(within(header).getByRole('combobox', { name: 'Language' }), {
      target: { value: 'fil' },
    });
    expect(
      await within(header).findByRole('button', { name: 'Lumipat sa maliwanag na mode' }),
    ).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Hindi makita ang pahina' })).toBeTruthy();
    expect(screen.getByText('Wala ang pahinang hiniling mo.')).toBeTruthy();

    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('link', { name: 'Bumalik sa home' }));
    expect(window.location.pathname).toBe(import.meta.env.BASE_URL);
    expect(screen.getByRole('heading', { name: i18n.t('home.aboutTitle') })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: i18n.t('notFound.title') })).toBeNull();
    expect(document.documentElement.dataset.uiTheme).toBe('dark');
    expect(within(header).getByRole<HTMLSelectElement>('combobox').value).toBe('fil');

    fireEvent.click(homeLink);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('renders the Tic Tac Toe route while preserving theme and language', async () => {
    window.history.replaceState({}, '', `${import.meta.env.BASE_URL}tic-tac-toe`);
    window.localStorage.setItem('portfolio-theme', 'light');
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    const header = screen.getByRole('banner');
    expect(window.location.pathname).toBe(`${import.meta.env.BASE_URL}tic-tac-toe`);
    expect(screen.getByRole('heading', { level: 1, name: 'Tic Tac Toe' })).toBeTruthy();

    fireEvent.click(within(header).getByRole('button', { name: 'Switch to dark mode' }));
    expect(document.documentElement.dataset.uiTheme).toBe('dark');

    fireEvent.change(within(header).getByRole('combobox', { name: 'Language' }), {
      target: { value: 'fil' },
    });
    expect(await screen.findByText('Online na silid · Supabase Realtime')).toBeTruthy();
  });

  it('navigates from the footer realtime demo link to the Tic Tac Toe page and scrolls to the top', () => {
    window.history.replaceState({}, '', import.meta.env.BASE_URL);
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    const footer = screen.getByRole('contentinfo');
    const demoLink = within(footer).getByRole('link', { name: 'Realtime Demo · Tic Tac Toe' });
    expect(demoLink.getAttribute('href')).toBe(`${import.meta.env.BASE_URL}tic-tac-toe`);

    fireEvent.click(demoLink);

    expect(window.location.pathname).toBe(`${import.meta.env.BASE_URL}tic-tac-toe`);
    expect(screen.getByRole('heading', { level: 1, name: 'Tic Tac Toe' })).toBeTruthy();
    expect(demoLink.getAttribute('aria-current')).toBe('page');
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, behavior: 'smooth' });

    vi.mocked(window.scrollTo).mockClear();
    window.history.replaceState({}, '', import.meta.env.BASE_URL);
    fireEvent(window, new PopStateEvent('popstate'));

    expect(window.location.pathname).toBe(import.meta.env.BASE_URL);
    expect(screen.getByRole('heading', { name: 'About me' })).toBeTruthy();
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('respects reduced motion when the footer realtime demo link scrolls to the top', () => {
    window.history.replaceState({}, '', import.meta.env.BASE_URL);
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) =>
        Object.assign(new EventTarget(), {
          matches: query === '(prefers-reduced-motion: reduce)',
        }),
      ),
    );
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    const demoLink = within(screen.getByRole('contentinfo')).getByRole('link', {
      name: 'Realtime Demo · Tic Tac Toe',
    });
    demoLink.addEventListener('click', (event) => event.preventDefault(), { once: true });
    fireEvent.click(demoLink, { ctrlKey: true });
    expect(window.scrollTo).not.toHaveBeenCalled();

    fireEvent.click(demoLink);
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, behavior: 'auto' });
  });
});
