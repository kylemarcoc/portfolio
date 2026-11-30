import type { ReactNode } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { ThemeProvider } from '@portfolio/theme';
import { Button, ErrorBoundary } from '@portfolio/ui';
import { PageContainer } from '@/shared/components/PageContainer';
import i18n from '../i18n';

function RootErrorFallback({ resetErrorBoundary }: { resetErrorBoundary: () => void }) {
  const { t } = useTranslation();

  return (
    <div className="relative isolate flex min-h-screen items-center py-16 text-ui-text">
      <div
        aria-hidden="true"
        className="portfolio-ambient-backdrop pointer-events-none fixed inset-0 -z-10"
      />
      <PageContainer>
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
            <Button onClick={resetErrorBoundary} className="min-h-11 px-5 text-sm font-medium">
              {t('errorBoundary.retry')}
            </Button>
          </div>
        </div>
      </PageContainer>
    </div>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <I18nextProvider i18n={i18n}>
      <ErrorBoundary
        chunkReloadKeyPrefix="portfolio-chunk-reload:"
        fallback={({ resetErrorBoundary }) => (
          <RootErrorFallback resetErrorBoundary={resetErrorBoundary} />
        )}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </ErrorBoundary>
    </I18nextProvider>
  );
}
