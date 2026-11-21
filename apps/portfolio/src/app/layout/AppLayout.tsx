import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AppHeader from './AppHeader';
import AppFooter from './AppFooter';

function getScrollBehavior(): ScrollBehavior {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

function findHashTarget(hash: string): HTMLElement | null {
  if (!hash.startsWith('#') || hash.length <= 1) return null;
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return document.getElementById(hash.slice(1));
  }
}

export default function AppLayout() {
  const { t } = useTranslation();
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const mainRef = useRef<HTMLElement>(null);
  const previousLocationRef = useRef<{ pathname: string; hash: string } | null>(null);

  useEffect(() => {
    const previous = previousLocationRef.current;
    previousLocationRef.current = { pathname, hash };

    if (hash) {
      const target = findHashTarget(hash);
      if (target && (!previous || previous.pathname !== pathname || previous.hash !== hash)) {
        target.scrollIntoView({ behavior: getScrollBehavior() });
      }
      return;
    }

    if (!previous || previous.pathname === pathname || navigationType === 'POP') return;

    window.scrollTo({ top: 0, behavior: getScrollBehavior() });
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname, hash, navigationType]);

  return (
    <div className="flex min-h-screen flex-col bg-ui-canvas text-ui-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-ui-md focus:bg-ui-action focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ui-on-action focus:outline-2 focus:outline-offset-2 focus:outline-ui-focus"
      >
        {t('navigation.skipToContent')}
      </a>
      <AppHeader />
      <main ref={mainRef} id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <AppFooter />
    </div>
  );
}
