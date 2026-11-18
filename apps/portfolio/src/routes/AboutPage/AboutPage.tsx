import { useTranslation } from 'react-i18next';
import { Link } from '@portfolio/ui';
import { LinkButton } from '@portfolio/ui/router';
import { projects } from '@/shared/content/portfolio-data';

const highlightKeys = ['experience', 'toolkit', 'education', 'storefront'] as const;

const stack = [
  'React 19',
  'React DOM',
  'React Hooks',
  'React Portals',
  'TypeScript',
  'Vite',
  'Tailwind CSS',
  'React Router DOM',
  'Redux Toolkit',
  'React Redux',
  'TanStack Query',
  'Axios',
  'Vitest',
  'Testing Library',
  'Oxlint',
];

export default function AboutPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-5xl px-5 py-12 sm:px-6 lg:px-8">
      <div className="rounded-[2rem] border border-ui-border bg-ui-surface p-8 shadow-ui-card sm:p-10">
        <h1 className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-ui-accent">
          {t('about.label')}
        </h1>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {highlightKeys.map((key) => (
            <article
              key={key}
              data-interactive-card
              className="rounded-2xl border border-ui-border bg-ui-surface-muted p-5"
            >
              <h2 className="text-lg font-semibold text-ui-text">
                {t(`about.highlights.${key}.title`)}
              </h2>
              <p className="mt-2 text-sm leading-6 text-ui-text-muted">
                {t(`about.highlights.${key}.description`)}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-ui-accent/30 bg-ui-accent-surface p-5">
          <h2 className="text-base font-semibold text-ui-text">{t('about.builtWith')}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {stack.map((item) => (
              <span
                key={item}
                className="rounded-full border border-ui-accent/30 bg-ui-surface px-3 py-1 text-xs font-medium text-ui-accent"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-4">
          <LinkButton to="/">{t('about.backHome')}</LinkButton>
          <Link href={projects[0].demoHref}>{t('about.shopDemo')}</Link>
        </div>
      </div>
    </div>
  );
}
