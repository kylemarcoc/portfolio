import { useTranslation } from 'react-i18next';
import { Card, RevealSection } from '@portfolio/ui';
import { experiences } from '../portfolioData';
import { SectionHeading } from './HomeShared';

/** Employment timeline cards listing roles, dates, highlights, and technologies. */
export function ExperienceSection({
  formatMonthYear,
}: {
  formatMonthYear: (date: { year: number; month: number }) => string;
}) {
  const { t } = useTranslation();

  return (
    <RevealSection
      id="experience"
      aria-labelledby="experience-title"
      className="scroll-mt-24 py-16 sm:py-24"
    >
      <SectionHeading
        eyebrow={t('home.experienceEyebrow')}
        title={t('home.experienceTitle')}
        id="experience-title"
      />
      <div className="grid gap-6">
        {experiences.map((experience, index) => (
          <article key={experience.id} aria-labelledby={`experience-company-${experience.id}`}>
            <Card
              className="grid gap-3 sm:grid-cols-[minmax(12rem,0.7fr)_1.3fr] sm:gap-10 [--ui-surface-default:var(--ui-surface-muted)]"
              style={{ marginBlock: 0 }}
            >
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-ui-text-muted">
                  {formatMonthYear(experience.startDate)} <span aria-hidden="true">–</span>{' '}
                  {experience.endDate
                    ? formatMonthYear(experience.endDate)
                    : t('portfolio.present')}
                </p>
                <h3
                  id={`experience-company-${experience.id}`}
                  className="mt-2 text-lg font-medium tracking-tight text-ui-text"
                >
                  {experience.company}
                </h3>
                <p className="mt-1 text-base font-medium leading-6 text-ui-text">
                  {t(`portfolio.experience.${experience.id}.role`)}
                </p>
                <p className="mt-1 text-sm text-ui-text-muted">
                  {t(`portfolio.experience.${experience.id}.location`)}
                </p>
              </div>
              <div>
                <ul className="space-y-3 border-l border-ui-border pl-5">
                  {experience.highlights.map((highlightKey) => (
                    <li
                      key={highlightKey}
                      className="relative text-sm leading-7 text-ui-text-muted"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -left-[1.34rem] top-[0.8rem] h-1.5 w-1.5 rounded-full bg-ui-accent"
                      ></span>
                      {t(`portfolio.experience.${experience.id}.highlights.${highlightKey}`)}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 border-t border-ui-border pt-4">
                  <h4
                    id={`experience-technologies-${index}`}
                    className="text-xs font-semibold uppercase tracking-[0.12em] text-ui-text-muted"
                  >
                    {t('home.technologies')}
                  </h4>
                  <ul
                    aria-labelledby={`experience-technologies-${index}`}
                    className="mt-3 flex flex-wrap gap-2"
                  >
                    {experience.technologies.split(',').map((rawTechnology) => {
                      const technology = rawTechnology.trim();
                      return (
                        <li
                          key={technology}
                          className="rounded-ui-sm border border-ui-border bg-ui-surface-muted px-2.5 py-1 text-xs font-medium leading-5 text-ui-text"
                        >
                          {technology}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </Card>
          </article>
        ))}
      </div>
    </RevealSection>
  );
}
