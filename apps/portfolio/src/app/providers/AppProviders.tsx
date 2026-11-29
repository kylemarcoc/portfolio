import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { Button } from '@portfolio/ui';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { PageContainer } from '@/shared/components/PageContainer';
import i18n from '../i18n';
import { ThemeProvider } from './ThemeProvider';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary
      fallback={({ resetErrorBoundary }) => (
        <div className="flex min-h-screen items-center bg-ui-canvas py-16 text-ui-text">
          <PageContainer>
            <div
              role="alert"
              className="mx-auto max-w-xl rounded-ui-lg border border-ui-border bg-ui-surface p-6 shadow-ui-card sm:p-8"
            >
              <h1 className="font-sans text-2xl font-semibold tracking-tight text-ui-text">
                {i18n.t('errorBoundary.title')}
              </h1>
              <p className="mt-2 text-sm leading-6 text-ui-text-muted">
                {i18n.t('errorBoundary.description')}
              </p>
              <div className="mt-6">
                <Button onClick={resetErrorBoundary} className="min-h-11 px-5 text-sm font-medium">
                  {i18n.t('errorBoundary.retry')}
                </Button>
              </div>
            </div>
          </PageContainer>
        </div>
      )}
    >
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>{children}</ThemeProvider>
      </I18nextProvider>
    </ErrorBoundary>
  );
}
