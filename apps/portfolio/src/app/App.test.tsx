import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { publicEnv } from '@/shared/config/env';
import App from './App';
import i18n, { LANGUAGE_STORAGE_KEY } from './i18n';
import AppLayout from './layout/AppLayout';
import { AppProviders } from './providers/AppProviders';

afterEach(async () => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState({}, '', '/');
  document.documentElement.classList.remove('dark');
  delete document.documentElement.dataset.uiTheme;
  document.documentElement.lang = 'en';
  document.title = '';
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
    const page = screen.getByRole('region', { name: 'About' });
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
    ).toBe(`${import.meta.env.BASE_URL}tic-tac-toe/`);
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
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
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
    expect(document.title).toBe('Hindi makita ang pahina - Kyle Marco Cabiling');

    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('link', { name: 'Bumalik sa home' }));
    expect(window.location.pathname).toBe(import.meta.env.BASE_URL);
    expect(document.title).toBe('Kyle Marco Cabiling - Portfolio');
    expect(document.activeElement).toBe(screen.getByRole('main'));
    expect(screen.getByRole('heading', { name: i18n.t('home.aboutTitle') })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: i18n.t('notFound.title') })).toBeNull();
    expect(document.documentElement.dataset.uiTheme).toBe('dark');
    expect(within(header).getByRole<HTMLSelectElement>('combobox').value).toBe('fil');

    fireEvent.click(homeLink);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('scrolls hash targets into view while respecting reduced motion', () => {
    window.history.replaceState({}, '', `${import.meta.env.BASE_URL}#contact`);
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) =>
        Object.assign(new EventTarget(), {
          matches: query === '(prefers-reduced-motion: reduce)',
        }),
      ),
    );
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;

    try {
      render(
        <AppProviders>
          <App />
        </AppProviders>,
      );

      expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ behavior: 'auto' });
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView;
    }
  });

  it('hands off the hero title into the header brand as the header meets it on scroll', () => {
    window.history.replaceState({}, '', import.meta.env.BASE_URL);
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    let heroTop = 220;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.tagName === 'HEADER') {
        return new DOMRect(0, 0, 1280, 68);
      }
      if (this.id === 'hero-title') {
        return new DOMRect(0, heroTop, 600, 140);
      }
      return new DOMRect(0, 0, 0, 0);
    });

    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );

    const homeLink = within(screen.getByRole('banner')).getByRole('link', {
      name: 'Kyle Marco Cabiling, home',
    });
    const heroHeading = screen.getByRole('heading', { level: 1, name: 'Kyle Marco Cabiling' });
    const heroText = heroHeading.querySelector('span');
    expect(homeLink.getAttribute('data-brand-state')).toBe('hidden');
    expect(heroText?.getAttribute('data-dock-state')).toBe('idle');

    heroTop = 68;
    fireEvent.scroll(window);
    expect(homeLink.getAttribute('data-brand-state')).toBe('visible');
    expect(heroText?.getAttribute('data-dock-state')).toBe('docking');
    expect(heroText?.style.transform).toContain('scale(');

    heroTop = 0;
    fireEvent.scroll(window);
    expect(heroText?.getAttribute('data-dock-state')).toBe('docked');
    expect(Number(heroText?.style.opacity)).toBe(0);

    heroTop = 180;
    fireEvent.scroll(window);
    expect(homeLink.getAttribute('data-brand-state')).toBe('hidden');
    expect(heroText?.getAttribute('data-dock-state')).toBe('idle');
    expect(heroText?.style.opacity).toBe('');
  });

  it('isolates route render errors inside the shell with bilingual recovery and navigation reset', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    let shouldCrash = true;

    function CrashableRoute() {
      if (shouldCrash) {
        throw new Error('Internal failure https://internal.example/secret-stack');
      }
      return <h1>Recovered route content</h1>;
    }

    render(
      <AppProviders>
        <MemoryRouter
          basename={publicEnv.BASE_URL}
          initialEntries={[`${publicEnv.BASE_URL}broken`]}
        >
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<Link to="/broken">Revisit broken</Link>} />
              <Route path="broken" element={<CrashableRoute />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AppProviders>,
    );

    const header = screen.getByRole('banner');
    const footer = screen.getByRole('contentinfo');
    const alert = screen.getByRole('alert');
    expect(header).toBeTruthy();
    expect(footer).toBeTruthy();
    expect(within(alert).getByRole('heading', { name: 'Something went wrong' })).toBeTruthy();
    expect(alert.textContent).not.toContain('secret-stack');

    fireEvent.change(within(header).getByRole('combobox', { name: 'Language' }), {
      target: { value: 'fil' },
    });
    expect(
      await within(alert).findByRole('heading', { name: 'May nangyaring problema' }),
    ).toBeTruthy();

    fireEvent.click(
      within(header).getByRole('link', { name: 'Kyle Marco Cabiling, pumunta sa home page' }),
    );
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: 'Revisit broken' }));
    expect(
      within(screen.getByRole('alert')).getByRole('heading', { name: 'May nangyaring problema' }),
    ).toBeTruthy();

    shouldCrash = false;
    fireEvent.click(
      within(screen.getByRole('alert')).getByRole('button', { name: 'Subukan muli' }),
    );
    expect(screen.getByRole('heading', { name: 'Recovered route content' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();

    consoleError.mockRestore();
  });
});
