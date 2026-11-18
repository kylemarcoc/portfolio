import type { ReactNode } from 'react';
import { CodeXml, Mail, MessageSquareText, Phone, Send } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Card,
  Dropdown,
  DropdownOption,
  Link,
  RevealSection,
  TextArea,
  TextInput,
} from '@portfolio/ui';
import { contactCards, profile } from '@/shared/content/portfolio-data';
import { buildContactMailtoUrl, type ContactFormValues } from './contactMailto';

const trimValue = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

const CONTACT_ICONS: Record<string, typeof Mail> = {
  email: Mail,
  phone: Phone,
};

function ContactField({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className={`block text-sm font-medium ${error ? 'text-ui-error' : 'text-ui-text'}`}
      >
        {label}{' '}
        <span aria-hidden="true" className="text-ui-accent">
          *
        </span>
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm font-normal text-ui-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** Direct contact channels and validated mailto contact form section. */
export function ContactSection({ newTabHintId }: { newTabHintId: string }) {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactFormValues>({
    mode: 'onBlur',
    defaultValues: { subject: 'collaboration' },
  });

  const handleContactSubmit = (values: ContactFormValues) => {
    window.location.assign(buildContactMailtoUrl(values, (key) => t(key), profile.email));
  };

  return (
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
              const ContactIcon = CONTACT_ICONS[card.id] ?? CodeXml;
              const isExternal = card.href.startsWith('https://');

              return (
                <Link
                  key={card.id}
                  href={card.href}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noreferrer' : undefined}
                  aria-describedby={isExternal ? newTabHintId : undefined}
                  className="group flex w-fit max-w-full items-center gap-3 rounded-ui-md p-2 text-ui-text! no-underline! hover:text-ui-text! focus-visible:outline-offset-2!"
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

        <Card className="[--ui-surface-default:var(--ui-surface-muted)]" style={{ marginBlock: 0 }}>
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
              <ContactField id="contact-name" label={t('home.name')} error={errors.name?.message}>
                <TextInput
                  id="contact-name"
                  autoComplete="name"
                  aria-describedby={errors.name ? 'contact-name-error' : undefined}
                  aria-invalid={Boolean(errors.name)}
                  className="mt-2 min-h-11"
                  placeholder={t('home.namePlaceholder')}
                  required
                  {...register('name', {
                    setValueAs: trimValue,
                    required: t('home.validation.nameRequired'),
                  })}
                />
              </ContactField>
              <ContactField
                id="contact-email"
                label={t('home.email')}
                error={errors.email?.message}
              >
                <TextInput
                  id="contact-email"
                  autoComplete="email"
                  aria-describedby={errors.email ? 'contact-email-error' : undefined}
                  aria-invalid={Boolean(errors.email)}
                  className="mt-2 min-h-11"
                  placeholder={t('home.emailPlaceholder')}
                  required
                  type="email"
                  {...register('email', {
                    setValueAs: trimValue,
                    required: t('home.validation.emailRequired'),
                    pattern: {
                      value: /^\S+@\S+\.\S+$/,
                      message: t('home.validation.emailInvalid'),
                    },
                  })}
                />
              </ContactField>
            </div>
            <ContactField
              id="contact-subject"
              label={t('home.subject')}
              error={errors.subject?.message}
            >
              <Dropdown
                id="contact-subject"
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
                <DropdownOption value="opportunity">{t('home.subjectOpportunity')}</DropdownOption>
                <DropdownOption value="other">{t('home.subjectOther')}</DropdownOption>
              </Dropdown>
            </ContactField>
            <ContactField
              id="contact-message"
              label={t('home.message')}
              error={errors.message?.message}
            >
              <TextArea
                id="contact-message"
                aria-describedby={errors.message ? 'contact-message-error' : undefined}
                aria-invalid={Boolean(errors.message)}
                className="mt-2 min-h-28"
                placeholder={t('home.messagePlaceholder')}
                required
                rows={4}
                {...register('message', {
                  setValueAs: trimValue,
                  required: t('home.validation.messageRequired'),
                })}
              />
            </ContactField>
            <div className="flex justify-end pt-1">
              <Button type="submit" className="min-h-11 px-5 text-sm font-medium">
                {t('home.openEmailApp')}
                <Send aria-hidden="true" focusable="false" className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </RevealSection>
  );
}
