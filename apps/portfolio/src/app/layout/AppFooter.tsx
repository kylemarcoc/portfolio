import { Container, Footer } from '@portfolio/ui';
import { profile } from '../../routes/portfolioData';
import { useTranslation } from 'react-i18next';
import { pageContainerClass } from './layoutStyles';

const technologies = ['React', 'React Hook Form', 'TypeScript', 'Vite', 'Tailwind CSS'];

export default function AppFooter() {
  const { t } = useTranslation();
  return (
    <Footer className="bg-transparent!" style={{ marginTop: 0 }}>
      <Container
        size="full"
        className={pageContainerClass}
        style={{ marginBlock: 0, paddingBlock: 0 }}
      >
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
