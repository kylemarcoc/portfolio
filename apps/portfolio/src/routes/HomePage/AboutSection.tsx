import { Trans, useTranslation } from 'react-i18next';
import { RevealSection, Text } from '@portfolio/ui';
import { education, experiences, skillGroups } from '@/shared/content/portfolio-data';
import { EmployerLink, SectionHeading } from './HomeShared';

type ExperienceId = (typeof experiences)[number]['id'];

function getExperienceById<T extends ExperienceId>(
  id: T,
): Extract<(typeof experiences)[number], { id: T }> {
  const entry = experiences.find(
    (item): item is Extract<(typeof experiences)[number], { id: T }> => item.id === id,
  );
  if (!entry) {
    throw new Error(`Missing experience entry for id "${id}".`);
  }
  return entry;
}

/** Biography, education, and categorized technical expertise section. */
export function AboutSection({
  newTabHintId,
  formatMonthYear,
}: {
  newTabHintId: string;
  formatMonthYear: (date: { year: number; month: number }) => string;
}) {
  const { t } = useTranslation();
  const currentExperience = getExperienceById('kpmg');
  const felixExperience = getExperienceById('felix');
  const fujitsuExperience = getExperienceById('fujitsu');

  return (
    <RevealSection
      id="about"
      aria-labelledby="about-title"
      className="scroll-mt-24 grid gap-12 py-16 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-20"
    >
      <div>
        <SectionHeading
          eyebrow={t('home.aboutEyebrow')}
          title={t('home.aboutTitle')}
          id="about-title"
        />
        <div className="max-w-prose space-y-5">
          <Text as="p" className="leading-8 text-ui-text-muted">
            {t('home.aboutDescription')}
          </Text>
          <Text as="p" className="leading-8 text-ui-text-muted">
            <Trans
              t={t}
              i18nKey="home.currentExperience"
              values={{
                company: currentExperience.company,
                role: t(`portfolio.experience.${currentExperience.id}.role`),
              }}
              components={{
                company: <strong className="font-medium text-ui-text" />,
                role: <strong className="font-medium text-ui-text" />,
              }}
            />
          </Text>
          <Text as="p" className="leading-8 text-ui-text-muted">
            <Trans
              t={t}
              i18nKey="home.previousExperience"
              values={{
                felixRole: t(`portfolio.experience.${felixExperience.id}.role`),
                felixCompany: felixExperience.company,
                fujitsuRole: t(`portfolio.experience.${fujitsuExperience.id}.role`),
                fujitsuCompany: fujitsuExperience.company,
              }}
              components={{
                felix: (
                  <EmployerLink href={felixExperience.websiteHref} describedBy={newTabHintId}>
                    {felixExperience.company}
                  </EmployerLink>
                ),
                fujitsu: (
                  <EmployerLink href={fujitsuExperience.websiteHref} describedBy={newTabHintId}>
                    {fujitsuExperience.company}
                  </EmployerLink>
                ),
              }}
            />
          </Text>
        </div>
        <div className="mt-10 border-t border-ui-border/80 pt-6">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-ui-text-muted">
            {t('home.education')}
          </h3>
          {education.map((item) => (
            <div key={item.id} className="mt-3">
              <p className="font-medium text-ui-text">{item.institution}</p>
              <p className="mt-1 text-sm text-ui-text-muted">
                {t(`portfolio.education.${item.id}.program`)} <span aria-hidden="true">·</span>{' '}
                {formatMonthYear(item.completedAt)} <span aria-hidden="true">·</span>{' '}
                {t(`portfolio.education.${item.id}.location`)}
              </p>
            </div>
          ))}
        </div>
      </div>
      <div className="lg:pt-2">
        <h3 className="mb-5 text-xs font-semibold uppercase tracking-[0.14em] text-ui-text-muted">
          {t('home.expertise')}
        </h3>
        <div className="divide-y divide-ui-border/80 border-y border-ui-border/80">
          {skillGroups.map((group) => (
            <div
              key={group.id}
              className="grid gap-2.5 py-4 sm:grid-cols-[minmax(9.5rem,0.65fr)_1.35fr] sm:gap-6"
            >
              <h4 className="text-sm font-medium text-ui-text">
                {t(`portfolio.skills.${group.id}`)}
              </h4>
              <ul className="flex flex-wrap gap-x-3.5 gap-y-1.5">
                {group.skills.map((skill) => (
                  <li key={skill} className="text-sm leading-6 text-ui-text/85">
                    <span aria-hidden="true" className="mr-1.5 text-ui-accent/55">
                      /
                    </span>
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
