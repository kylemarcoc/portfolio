import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { Footer } from '@portfolio/ui';
import { PageContainer } from '@/shared/components/PageContainer';
import { profile } from '@/shared/content/portfolio-data';

const technologies = ['React', 'React Hook Form', 'TypeScript', 'Vite', 'Tailwind CSS'];

export default function AppFooter() {
  const { t } = useTranslation();
  return (
    <Footer className="bg-transparent!" style={{ marginTop: 0 }}>
      <PageContainer>
        <div className="flex flex-col gap-2 text-xs text-ui-text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>
            {profile.firstName} {profile.lastName} <span aria-hidden="true">·</span>{' '}
            {t('portfolio.profile.footerRole')}
          </span>
          <NavLink
            to="/tic-tac-toe"
            className={({ isActive }) =>
              `inline-flex w-fit items-center gap-1.5 font-medium no-underline! transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ui-focus ${
                isActive
                  ? 'text-ui-accent!'
                  : 'text-ui-text-muted! hover:text-ui-text! hover:underline!'
              }`
            }
          >
            {t('footer.realtimeDemo')}
          </NavLink>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-ui-text-muted">
          <span>{t('footer.poweredBy')}</span>
          <ul aria-label={t('home.technologies')} className="flex flex-wrap gap-2">
            {technologies.map((technology) => (
              <li
                key={technology}
                className="rounded-full border border-ui-border px-2.5 py-1 text-ui-text"
              >
                {technology}
              </li>
            ))}
          </ul>
        </div>
      </PageContainer>
    </Footer>
  );
}
