import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AppHeader from './AppHeader';
import AppFooter from './AppFooter';

export default function AppLayout() {
  const { t } = useTranslation();
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const previousPathnameRef = useRef(pathname);

  useEffect(() => {
    if (previousPathnameRef.current === pathname) return;
    previousPathnameRef.current = pathname;

    if (navigationType === 'POP' || hash) return;

    const shouldReduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' });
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
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <AppFooter />
    </div>
  );
}
