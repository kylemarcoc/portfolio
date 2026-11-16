import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import {
  ArrowUpRight,
  CodeXml,
  FileText,
  Mail,
  MessageSquareText,
  Phone,
  Send,
} from 'lucide-react';
import {
  Card,
  Container,
  Dropdown,
  DropdownOption,
  Link,
  RevealSection,
  Text,
  TextArea,
  TextInput,
} from '@portfolio/ui';
import { buildContactMailtoUrl, type ContactFormValues } from './contactMailto';
import { contactCards, education, experiences, profile, skillGroups } from '../portfolioData';

function EmployerLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noreferrer"
      className="w-fit font-medium decoration-ui-accent hover:decoration-ui-action focus-visible:outline-offset-4!"
    >
      {children}
    </Link>
  );
}

function SectionHeading({ eyebrow, title, id }: { eyebrow: string; title: string; id?: string }) {
  return (
    <div className="mb-10 flex items-end gap-5 border-b border-ui-border pb-5 sm:mb-12">
      <span aria-hidden="true" className="mb-2 h-8 w-1 shrink-0 bg-ui-accent" />
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-ui-accent">
          {eyebrow}
        </p>
        <h2
          id={id}
          className="font-serif text-4xl font-medium tracking-tight text-ui-text sm:text-5xl"
        >
          {title}
        </h2>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactFormValues>({
    mode: 'onBlur',
    defaultValues: { subject: 'collaboration' },
  });
  const locale = i18n.resolvedLanguage?.startsWith('fil') ? 'fil-PH' : 'en-PH';
  const dateFormatter = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
  const formatMonthYear = (date: { year: number; month: number }) =>
    dateFormatter.format(new Date(date.year, date.month - 1, 1));
  const handleContactSubmit = (values: ContactFormValues) => {
    window.location.assign(buildContactMailtoUrl(values, (key) => t(key), profile.email));
  };

  return (
    <Container
      size="full"
      className="relative isolate my-0! max-w-6xl! px-5! py-0! sm:px-8! lg:px-10!"
    >
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="motion-drift absolute -left-48 -top-52 h-[32rem] w-[32rem] rounded-full bg-ui-accent/20 blur-3xl" />
        <div className="motion-drift [animation-delay:-9s] absolute -right-52 top-[35%] h-[38rem] w-[38rem] rounded-full bg-ui-accent/10 blur-3xl" />
      </div>
      <RevealSection
        aria-labelledby="hero-title"
        className="grid gap-12 pb-20 pt-16 sm:pb-28 sm:pt-24 lg:grid-cols-[1.35fr_0.65fr] lg:items-end lg:gap-20 lg:pt-32"
      >
        <div>
          <p className="mb-8 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.12em] text-ui-accent">
            <span aria-hidden="true" className="h-2 w-2 rotate-45 bg-ui-accent" />
            {t('home.heroEyebrow')} <span aria-hidden="true">/</span> {t('home.since2017')}
          </p>
          <h1
            id="hero-title"
            aria-label={`${profile.firstName} ${profile.lastName}`}
            className="max-w-4xl font-serif text-5xl font-medium leading-[0.98] tracking-[-0.045em] text-ui-text sm:text-7xl lg:text-[6rem] xl:text-[7rem]"
          >
            {profile.firstName}
            <br />
            {profile.lastName}
          </h1>
          <div className="mt-8 max-w-2xl border-l-2 border-ui-accent pl-5 sm:pl-6">
            <p className="text-2xl font-semibold text-ui-text">{t('portfolio.profile.role')}</p>
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-12 items-center justify-center gap-3 rounded-ui-md bg-ui-action px-5 text-sm font-medium text-ui-on-action! no-underline! hover:bg-ui-action-hover focus-visible:outline-offset-4!"
            >
              {t('home.contact')}
              <ArrowUpRight aria-hidden="true" focusable="false" className="h-4 w-4" />
            </Link>
            <Link
              href={`${import.meta.env.BASE_URL}Kyle_Marco_Cabiling_Frontend_Engineer_Resume.pdf`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-ui-md border border-ui-border px-5 text-sm font-medium text-ui-text no-underline! hover:bg-ui-surface-muted focus-visible:outline-offset-4!"
            >
              <FileText aria-hidden="true" focusable="false" className="h-4 w-4" />
              {t('home.resumeLink')}
            </Link>
          </div>
        </div>
        <img
          src={`${import.meta.env.BASE_URL}images/profile.jpg`}
          alt={t('home.portraitAlt', { name: `${profile.firstName} ${profile.lastName}` })}
          className="motion-flip hidden lg:!block my-auto h-48 w-48 rounded-full border border-ui-border object-cover object-center sm:h-56 sm:w-56 lg:mx-0 lg:h-64 lg:w-64 lg:justify-self-end"
        />
      </RevealSection>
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
          <Text as="p" className="leading-8!">
            {t('home.aboutDescription')}
          </Text>
          <br />
          <Text as="p" className="leading-8!">
            <Trans
              t={t}
              i18nKey="home.currentExperience"
              values={{
                company: experiences[0].company,
                role: t(`portfolio.experience.${experiences[0].id}.role`),
              }}
              components={{ company: <b />, role: <b /> }}
            />
          </Text>
          <br />
          <Text as="p" className="leading-8!">
            <Trans
              t={t}
              i18nKey="home.previousExperience"
              values={{
                felixRole: t(`portfolio.experience.${experiences[1].id}.role`),
                felixCompany: experiences[1].company,
                fujitsuRole: t(`portfolio.experience.${experiences[2].id}.role`),
                fujitsuCompany: experiences[2].company,
              }}
              components={{
                felix: (
                  <EmployerLink href="https://www.felix.net/">
                    {experiences[1].company}
                  </EmployerLink>
                ),
                fujitsu: (
                  <EmployerLink href="https://weserv.com/home">
                    {experiences[2].company}
                  </EmployerLink>
                ),
              }}
            />
          </Text>
          <div className="mt-10 border-t border-ui-border pt-5">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-ui-text-muted">
              {t('home.education')}
            </p>
            {education.slice(0, 1).map((item) => (
              <div key={item.institution} className="mt-3">
                <p className="font-medium text-ui-text">{item.institution}</p>
                <p className="mt-1 text-sm text-ui-text-muted">
                  {t('portfolio.education.university.program')} <span aria-hidden="true">·</span>{' '}
                  {formatMonthYear(item.completedAt)} <span aria-hidden="true">·</span>{' '}
                  {item.location}
                </p>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-5 text-xs font-medium uppercase tracking-[0.16em] text-ui-text-muted">
            {t('home.expertise')}
          </p>
          <div className="divide-y divide-ui-border border-y border-ui-border">
            {skillGroups.map((group) => (
              <div
                key={group.id}
                className="grid gap-3 py-5 sm:grid-cols-[minmax(10rem,0.7fr)_1.3fr] sm:gap-6"
              >
                <h3 className="text-sm font-medium text-ui-text">
                  {t(`portfolio.skills.${group.id}`)}
                </h3>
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
                      {experience.technologies
                        .split(',')
                        .map((technology) => technology.trim())
                        .map((technology) => (
                          <li
                            key={technology}
                            className="rounded-ui-sm border border-ui-border bg-ui-surface-muted px-2.5 py-1 text-xs font-medium leading-5 text-ui-text"
                          >
                            {technology}
                          </li>
                        ))}
                    </ul>
                  </div>
                </div>
              </Card>
            </article>
          ))}
        </div>
      </RevealSection>
      <RevealSection
        id="contact"
        aria-labelledby="contact-title"
        className="scroll-mt-24 py-16 sm:py-24"
      >
        <h2 id="contact-title" className="sr-only">
          {t('home.contactTitle')}
        </h2>
        <div className="grid gap-10 lg:grid-cols-[minmax(16rem,0.78fr)_minmax(0,1.22fr)] lg:items-center lg:gap-16">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-ui-accent">
              {t('home.contactEyebrow')}
            </p>
            <h3 className="font-serif text-4xl font-medium leading-[1.05] tracking-tight text-ui-text sm:text-5xl">
              {t('home.contactHeadline')}
            </h3>
            <p className="mt-5 max-w-lg leading-7 text-ui-text-muted">
              {t('home.contactDescription')}
            </p>

            <div className="mt-8 space-y-3">
              {contactCards.map((card) => {
                const ContactIcon =
                  card.id === 'email' ? Mail : card.id === 'phone' ? Phone : CodeXml;
                const isExternal = card.href.startsWith('https://');

                return (
                  <Link
                    key={card.id}
                    href={card.href}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noreferrer' : undefined}
                    className="group flex w-fit max-w-full items-center gap-3 rounded-ui-md p-2 no-underline! focus-visible:outline-offset-2!"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-ui-md bg-ui-accent/10 text-ui-accent transition-colors group-hover:bg-ui-accent/15 motion-reduce:transition-none">
                      {card.id === 'linkedin' ? (
                        <span aria-hidden="true" className="font-semibold tracking-tight">
                          in
                        </span>
                      ) : (
                        <ContactIcon aria-hidden="true" focusable="false" className="h-5 w-5" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm text-ui-text-muted">
                        {t(`portfolio.contact.${card.id}`)}
                      </span>
                      <span className="block break-all font-medium text-ui-text group-hover:text-ui-accent">
                        {card.value}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          <Card
            className="[--ui-surface-default:var(--ui-surface-muted)]"
            style={{ marginBlock: 0 }}
          >
            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-ui-md bg-ui-accent/10 text-ui-accent">
                <MessageSquareText aria-hidden="true" focusable="false" className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-xl font-semibold tracking-tight text-ui-text">
                  {t('home.sendMessage')}
                </h3>
                <p className="mt-1 text-sm text-ui-text-muted">{t('home.messageDeliveryHint')}</p>
              </div>
            </div>

            <form className="space-y-4" noValidate onSubmit={handleSubmit(handleContactSubmit)}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label
                  className={`block text-sm font-medium ${errors.name ? 'text-ui-error' : 'text-ui-text'}`}
                >
                  {t('home.name')}{' '}
                  <span aria-hidden="true" className="text-ui-accent">
                    *
                  </span>
                  <TextInput
                    autoComplete="name"
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    aria-invalid={Boolean(errors.name)}
                    className="mt-2 min-h-11"
                    placeholder={t('home.namePlaceholder')}
                    required
                    {...register('name', { required: t('home.validation.nameRequired') })}
                  />
                  {errors.name && (
                    <p
                      id="contact-name-error"
                      role="alert"
                      className="mt-1 text-sm font-normal text-ui-error"
                    >
                      {errors.name.message}
                    </p>
                  )}
                </label>
                <label
                  className={`block text-sm font-medium ${errors.email ? 'text-ui-error' : 'text-ui-text'}`}
                >
                  {t('home.email')}{' '}
                  <span aria-hidden="true" className="text-ui-accent">
                    *
                  </span>
                  <TextInput
                    autoComplete="email"
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    aria-invalid={Boolean(errors.email)}
                    className="mt-2 min-h-11"
                    placeholder={t('home.emailPlaceholder')}
                    required
                    type="email"
                    {...register('email', {
                      required: t('home.validation.emailRequired'),
                      pattern: {
                        value: /^\S+@\S+\.\S+$/,
                        message: t('home.validation.emailInvalid'),
                      },
                    })}
                  />
                  {errors.email && (
                    <p
                      id="contact-email-error"
                      role="alert"
                      className="mt-1 text-sm font-normal text-ui-error"
                    >
                      {errors.email.message}
                    </p>
                  )}
                </label>
              </div>
              <label
                className={`block text-sm font-medium ${errors.subject ? 'text-ui-error' : 'text-ui-text'}`}
              >
                {t('home.subject')}{' '}
                <span aria-hidden="true" className="text-ui-accent">
                  *
                </span>
                <Dropdown
                  aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                  aria-invalid={Boolean(errors.subject)}
                  className="mt-2"
                  required
                  {...register('subject', {
                    required: t('home.validation.subjectRequired'),
                  })}
                >
                  <DropdownOption value="collaboration">
                    {t('home.subjectCollaboration')}
                  </DropdownOption>
                  <DropdownOption value="opportunity">
                    {t('home.subjectOpportunity')}
                  </DropdownOption>
                  <DropdownOption value="other">{t('home.subjectOther')}</DropdownOption>
                </Dropdown>
                {errors.subject && (
                  <p
                    id="contact-subject-error"
                    role="alert"
                    className="mt-1 text-sm font-normal text-ui-error"
                  >
                    {errors.subject.message}
                  </p>
                )}
              </label>
              <label
                className={`block text-sm font-medium ${errors.message ? 'text-ui-error' : 'text-ui-text'}`}
              >
                {t('home.message')}{' '}
                <span aria-hidden="true" className="text-ui-accent">
                  *
                </span>
                <TextArea
                  aria-describedby={errors.message ? 'contact-message-error' : undefined}
                  aria-invalid={Boolean(errors.message)}
                  className="mt-2 min-h-28"
                  placeholder={t('home.messagePlaceholder')}
                  required
                  rows={4}
                  {...register('message', { required: t('home.validation.messageRequired') })}
                />
                {errors.message && (
                  <p
                    id="contact-message-error"
                    role="alert"
                    className="mt-1 text-sm font-normal text-ui-error"
                  >
                    {errors.message.message}
                  </p>
                )}
              </label>
              <div className="flex justify-end pt-1">
                <button
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-ui-md bg-ui-action px-5 text-sm font-medium text-ui-on-action transition-colors hover:bg-ui-action-hover motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ui-accent"
                  type="submit"
                >
                  {t('home.openEmailApp')}
                  <Send aria-hidden="true" focusable="false" className="h-4 w-4" />
                </button>
              </div>
            </form>
          </Card>
        </div>
      </RevealSection>
    </Container>
  );
}
