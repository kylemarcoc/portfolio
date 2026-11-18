import { useCallback, useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Container } from '@portfolio/ui';
import { pageContainerClass } from '../../app/layout/layoutStyles';
import { HeroSection } from './HeroSection';
import { AboutSection } from './AboutSection';
import { ExperienceSection } from './ExperienceSection';
import { ContactSection } from './ContactSection';

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const newTabHintId = useId();
  const locale = i18n.resolvedLanguage?.startsWith('fil') ? 'fil-PH' : 'en-PH';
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
    <Container
      size="full"
      className={`relative isolate ${pageContainerClass}`}
      style={{ marginBlock: 0, paddingBlock: 0 }}
    >
      <span id={newTabHintId} className="sr-only">
        {t('home.opensInNewTab')}
      </span>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="motion-drift absolute -left-48 -top-52 h-[32rem] w-[32rem] rounded-full bg-ui-accent/20 blur-3xl" />
        <div className="motion-drift [animation-delay:-9s] absolute -right-52 top-[35%] h-[38rem] w-[38rem] rounded-full bg-ui-accent/10 blur-3xl" />
      </div>
      <HeroSection newTabHintId={newTabHintId} />
      <AboutSection newTabHintId={newTabHintId} formatMonthYear={formatMonthYear} />
      <ExperienceSection formatMonthYear={formatMonthYear} />
      <ContactSection newTabHintId={newTabHintId} />
    </Container>
  );
}
