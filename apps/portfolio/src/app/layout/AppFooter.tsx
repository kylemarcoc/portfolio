import { Container, Footer } from '@portfolio/ui';
import { profile } from '../../routes/portfolioData';
import { useTranslation } from 'react-i18next';

const technologies = ['React', 'React Hook Form', 'TypeScript', 'Vite', 'Tailwind CSS'];

export default function AppFooter() {
  const { t } = useTranslation();
  return (
    <Footer className="mt-0! bg-transparent!">
      <Container size="full" className="my-0! max-w-6xl! px-5! py-0! sm:px-8! lg:px-10!">
        <div className="flex flex-col gap-2 text-xs text-ui-text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>
            {profile.firstName} {profile.lastName} <span aria-hidden="true">·</span>{' '}
            {t('portfolio.profile.footerRole')}
          </span>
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
      </Container>
    </Footer>
  );
}
