import type { ReactNode } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { ThemeProvider } from '@portfolio/theme';
import { Button, Card, Container, ErrorBoundary } from '@portfolio/ui';
import i18n from '../i18n';

function RootErrorFallback({ resetErrorBoundary }: { resetErrorBoundary: () => void }) {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen items-center bg-ui-canvas py-16 text-ui-text">
      <Container size="full" className="my-0 max-w-6xl px-5 py-0 sm:px-8 lg:px-10">
        <Card role="alert" variant="elevated" className="mx-auto my-0 max-w-xl p-6 sm:p-8">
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
        </Card>
      </Container>
    </div>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <I18nextProvider i18n={i18n}>
      <ErrorBoundary
        chunkReloadKeyPrefix="tic-tac-toe-chunk-reload:"
        fallback={({ resetErrorBoundary }) => (
          <RootErrorFallback resetErrorBoundary={resetErrorBoundary} />
        )}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </ErrorBoundary>
    </I18nextProvider>
  );
}
