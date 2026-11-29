import { useTranslation } from 'react-i18next';
import { RevealSection } from '@portfolio/ui';
import { GlassCard } from '@/shared/components/GlassCard';
import { experiences } from '@/shared/content/portfolio-data';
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
        {experiences.map((experience) => {
          const isCurrent = experience.endDate === null;

          return (
            <article key={experience.id} aria-labelledby={`experience-company-${experience.id}`}>
              <GlassCard
                interactive
                className="grid gap-6 sm:grid-cols-[minmax(12.5rem,0.68fr)_1.32fr] sm:gap-10"
              >
                <div className="sm:sticky sm:top-24 sm:self-start">
                  <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-ui-text-muted">
                    {isCurrent && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-ui-accent"
                      />
                    )}
                    <span>
                      {formatMonthYear(experience.startDate)} <span aria-hidden="true">–</span>{' '}
                      {experience.endDate
                        ? formatMonthYear(experience.endDate)
                        : t('portfolio.present')}
                    </span>
                  </p>
                  <h3
                    id={`experience-company-${experience.id}`}
                    className="mt-2.5 text-lg font-semibold tracking-tight text-ui-text"
                  >
                    {experience.company}
                  </h3>
                  <p className="mt-1 text-sm font-medium leading-6 text-ui-accent">
                    {t(`portfolio.experience.${experience.id}.role`)}
                  </p>
                  <p className="mt-1 text-xs text-ui-text-muted">
                    {t(`portfolio.experience.${experience.id}.location`)}
                  </p>
                </div>
                <div>
                  <ul className="space-y-3 border-l border-ui-border/80 pl-5 dark:border-white/12">
                    {experience.highlights.map((highlightKey) => (
                      <li key={highlightKey} className="relative text-sm leading-6 text-ui-text/85">
                        <span
                          aria-hidden="true"
                          className="absolute -left-[1.34rem] top-[0.65rem] h-1.5 w-1.5 rounded-full bg-ui-accent/80"
                        />
                        {t(`portfolio.experience.${experience.id}.highlights.${highlightKey}`)}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 border-t border-ui-border/80 pt-4 dark:border-white/12">
                    <h4
                      id={`experience-technologies-${experience.id}`}
                      className="text-xs font-semibold uppercase tracking-[0.12em] text-ui-text-muted"
                    >
                      {t('home.technologies')}
                    </h4>
                    <ul
                      aria-labelledby={`experience-technologies-${experience.id}`}
                      className="mt-3 flex flex-wrap gap-1.5"
                    >
                      {experience.technologies.map((technology) => (
                        <li
                          key={technology}
                          className="rounded-ui-sm border border-ui-border/85 bg-ui-surface/65 px-2.5 py-0.5 text-xs font-medium leading-5 text-ui-text/90 backdrop-blur-xs dark:border-white/12 dark:bg-white/[0.06]"
                        >
                          {technology}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </GlassCard>
            </article>
          );
        })}
      </div>
    </RevealSection>
  );
}
