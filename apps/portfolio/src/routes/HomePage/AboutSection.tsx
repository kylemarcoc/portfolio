import { Trans, useTranslation } from 'react-i18next';
import { RevealSection, Text } from '@portfolio/ui';
import { education, experiences, skillGroups } from '@/shared/content/portfolio-data';
import { EmployerLink, SectionHeading } from './HomeShared';

/** Biography, education, and categorized technical expertise section. */
export function AboutSection({
  newTabHintId,
  formatMonthYear,
}: {
  newTabHintId: string;
  formatMonthYear: (date: { year: number; month: number }) => string;
}) {
  const { t } = useTranslation();
  const [currentExperience, felixExperience, fujitsuExperience] = experiences;

  return (
    <RevealSection
      id="about"
      aria-labelledby="about-title"
      className="scroll-mt-24 grid gap-12 py-16 sm:py-24 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24"
    >
      <div className="[--ui-text-default:var(--ui-text-muted)]">
        <SectionHeading
          eyebrow={t('home.aboutEyebrow')}
          title={t('home.aboutTitle')}
          id="about-title"
        />
        <div className="space-y-6">
          <Text as="p" className="leading-8!">
            {t('home.aboutDescription')}
          </Text>
          <Text as="p" className="leading-8!">
            <Trans
              t={t}
              i18nKey="home.currentExperience"
              values={{
                company: currentExperience.company,
                role: t(`portfolio.experience.${currentExperience.id}.role`),
              }}
              components={{ company: <strong />, role: <strong /> }}
            />
          </Text>
          <Text as="p" className="leading-8!">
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
        <div className="mt-10 border-t border-ui-border pt-5">
          <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-ui-text-muted">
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
      <div>
        <h3 className="mb-5 text-xs font-medium uppercase tracking-[0.16em] text-ui-text-muted">
          {t('home.expertise')}
        </h3>
        <div className="divide-y divide-ui-border border-y border-ui-border">
          {skillGroups.map((group) => (
            <div
              key={group.id}
              className="grid gap-3 py-5 sm:grid-cols-[minmax(10rem,0.7fr)_1.3fr] sm:gap-6"
            >
              <h4 className="text-sm font-medium text-ui-text">
                {t(`portfolio.skills.${group.id}`)}
              </h4>
              <ul className="flex flex-wrap gap-x-4 gap-y-2">
                {group.skills.map((skill) => (
                  <li key={skill} className="text-sm leading-6 text-ui-text-muted">
                    <span aria-hidden="true" className="mr-2 text-ui-accent">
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
