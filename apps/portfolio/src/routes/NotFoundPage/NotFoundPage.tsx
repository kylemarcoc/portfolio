import { useEffect } from 'react';
import { LinkButton } from '@portfolio/ui/router';
import { useTranslation } from 'react-i18next';
import { profile } from '@/shared/content/portfolio-data';

export default function NotFoundPage() {
  const { t } = useTranslation();
  const pageTitle = t('notFound.pageTitle', {
    name: `${profile.firstName} ${profile.lastName}`,
  });

  useEffect(() => {
    document.title = pageTitle;
  }, [pageTitle]);

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-6 lg:px-8">
      <div className="rounded-[2rem] border border-ui-border bg-ui-surface p-8 text-center shadow-ui-card">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-ui-accent">404</p>
        <h1 className="mt-3 font-sans text-3xl font-semibold tracking-[-0.025em] text-ui-text sm:text-4xl">
          {t('notFound.title')}
        </h1>
        <p className="mt-4 text-ui-text-muted">{t('notFound.description')}</p>
        <div className="mt-8 flex justify-center">
          <LinkButton to="/">{t('notFound.home')}</LinkButton>
        </div>
      </div>
    </div>
  );
}
