import { useCallback, useEffect, useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { PageContainer } from '@/shared/components/PageContainer';
import { profile } from '@/shared/content/portfolio-data';
import { getIntlLocale } from '@/shared/lib/language';
import { HeroSection } from './HeroSection';
import { AboutSection } from './AboutSection';
import { ExperienceSection } from './ExperienceSection';
import { ContactSection } from './ContactSection';

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const newTabHintId = useId();
  const locale = getIntlLocale(i18n.resolvedLanguage ?? i18n.language);
  const fullName = `${profile.firstName} ${profile.lastName}`;
  const pageTitle = t('home.pageTitle', { name: fullName });

  useEffect(() => {
    document.title = pageTitle;
  }, [pageTitle]);

  const dateFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }),
    [locale],
  );
  const formatMonthYear = useCallback(
    (date: { year: number; month: number }) =>
      dateFormatter.format(new Date(date.year, date.month - 1, 1)),
    [dateFormatter],
  );

  return (
    <PageContainer>
      <span id={newTabHintId} className="sr-only">
        {t('home.opensInNewTab')}
      </span>
      <HeroSection newTabHintId={newTabHintId} />
      <AboutSection newTabHintId={newTabHintId} formatMonthYear={formatMonthYear} />
      <ExperienceSection formatMonthYear={formatMonthYear} />
      <ContactSection newTabHintId={newTabHintId} />
    </PageContainer>
  );
}
