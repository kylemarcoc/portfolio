import { Suspense, useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, ErrorBoundary } from '@portfolio/ui';
import { PageContainer } from '@/shared/components/PageContainer';
import AppHeader from './AppHeader';
import AppFooter from './AppFooter';

function getScrollBehavior(): ScrollBehavior {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

function findHashTarget(hash: string): HTMLElement | null {
  if (!hash.startsWith('#') || hash.length <= 1) return null;
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch (error) {
    if (error instanceof URIError) {
      return document.getElementById(hash.slice(1));
    }
    throw error;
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
    <div className="relative isolate flex min-h-screen flex-col text-ui-text">
      <div
        aria-hidden="true"
        className="portfolio-ambient-backdrop pointer-events-none fixed inset-0 -z-10"
      />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-ui-md focus:bg-ui-action focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ui-on-action focus:outline-2 focus:outline-offset-2 focus:outline-ui-focus"
      >
        {t('navigation.skipToContent')}
      </a>
      <AppHeader />
      <main ref={mainRef} id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <ErrorBoundary
          resetKeys={[pathname]}
          chunkReloadKeyPrefix="portfolio-chunk-reload:"
          fallback={({ resetErrorBoundary }) => (
            <PageContainer className="py-16 sm:py-24">
              <div
                role="alert"
                className="portfolio-glass-card mx-auto max-w-xl rounded-ui-lg border p-6 sm:p-8"
              >
                <h1 className="font-sans text-2xl font-semibold tracking-tight text-ui-text">
                  {t('errorBoundary.title')}
                </h1>
                <p className="mt-2 text-sm leading-6 text-ui-text-muted">
                  {t('errorBoundary.description')}
                </p>
                <div className="mt-6">
                  <Button
                    onClick={resetErrorBoundary}
                    className="min-h-11 px-5 text-sm font-medium"
                  >
                    {t('errorBoundary.retry')}
                  </Button>
                </div>
              </div>
            </PageContainer>
          )}
        >
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <AppFooter />
    </div>
  );
}
