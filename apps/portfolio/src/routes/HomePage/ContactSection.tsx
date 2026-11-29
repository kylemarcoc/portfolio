import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  Check,
  CodeXml,
  Copy,
  Mail,
  MessageSquareText,
  Phone,
  RotateCcw,
  Send,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Dropdown,
  DropdownOption,
  Link,
  RevealSection,
  TextArea,
  TextInput,
} from '@portfolio/ui';
import { GlassCard } from '@/shared/components/GlassCard';
import { contactCards, profile } from '@/shared/content/portfolio-data';
import { buildContactDraft, type ContactFormValues } from './contactMailto';
import { createContactFormResolver } from './schemas/contactFormSchema';

const DEFAULT_CONTACT_VALUES: ContactFormValues = {
  name: '',
  email: '',
  subject: 'collaboration',
  message: '',
};

type CopyStatus = 'idle' | 'copied' | 'failed';

type SubmittedDraftState = {
  revision: number;
  values: ContactFormValues;
  copyStatus: CopyStatus;
};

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
        <p id={`${id}-error`} className="mt-1 text-sm font-normal text-ui-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** Direct contact channels and validated mailto contact form section. */
export function ContactSection({ newTabHintId }: { newTabHintId: string }) {
  const { t, i18n } = useTranslation();
  const fieldIdPrefix = useId();
  const nameFieldId = `${fieldIdPrefix}-name`;
  const emailFieldId = `${fieldIdPrefix}-email`;
  const subjectFieldId = `${fieldIdPrefix}-subject`;
  const messageFieldId = `${fieldIdPrefix}-message`;
  const [draftState, setDraftState] = useState<SubmittedDraftState | null>(null);
  const draftRevisionRef = useRef(0);

  const resolvedLanguage = i18n.resolvedLanguage ?? i18n.language;
  const resolver = useMemo(
    () =>
      createContactFormResolver((key, options) =>
        i18n.t(key, { ...options, lng: resolvedLanguage }),
      ),
    [i18n, resolvedLanguage],
  );

  const {
    register,
    handleSubmit,
    reset,
    trigger,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ContactFormValues>({
    mode: 'onBlur',
    defaultValues: DEFAULT_CONTACT_VALUES,
    resolver,
  });

  const previousLanguageRef = useRef(resolvedLanguage);
  useEffect(() => {
    if (previousLanguageRef.current === resolvedLanguage) {
      return;
    }
    previousLanguageRef.current = resolvedLanguage;

    const erroredFields = Object.keys(errors) as Array<keyof ContactFormValues>;
    if (erroredFields.length > 0) {
      void trigger(erroredFields);
    }
  }, [errors, resolvedLanguage, trigger]);

  const hasErrors = Object.keys(errors).length > 0;
  const canClearForm = isDirty || hasErrors || draftState !== null;

  const handleContactSubmit = (values: ContactFormValues) => {
    const draft = buildContactDraft(values, (key) => t(key), profile.email);
    setDraftState({
      revision: ++draftRevisionRef.current,
      values,
      copyStatus: 'idle',
    });
    try {
      window.location.assign(draft.mailtoUrl);
    } catch {
      // Browsers or embedded webviews without a registered mailto handler may throw;
      // keep the confirmation panel and clipboard fallback visible for manual copying.
    }
  };

  const handleCopyDraft = async () => {
    if (!draftState) return;

    const { revision, values } = draftState;
    const draft = buildContactDraft(values, (key) => t(key), profile.email);

    try {
      const writeText = navigator.clipboard?.writeText;
      if (typeof writeText !== 'function') {
        throw new Error('Clipboard unavailable');
      }
      await writeText.call(navigator.clipboard, draft.clipboardText);
      setDraftState((current) =>
        current && current.revision === revision ? { ...current, copyStatus: 'copied' } : current,
      );
    } catch {
      setDraftState((current) =>
        current && current.revision === revision ? { ...current, copyStatus: 'failed' } : current,
      );
    }
  };

  const handleClearForm = () => {
    reset(DEFAULT_CONTACT_VALUES);
    setDraftState(null);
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
      <div className="grid gap-10 lg:grid-cols-[minmax(16rem,0.82fr)_minmax(0,1.18fr)] lg:items-start lg:gap-16">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ui-accent">
            {t('home.contactEyebrow')}
          </p>
          <h3 className="mt-1 font-sans text-2xl font-semibold leading-[1.15] tracking-[-0.02em] text-ui-text sm:text-3xl">
            {t('home.contactHeadline')}
          </h3>
          <p className="mt-4 max-w-md leading-7 text-ui-text-muted">
            {t('home.contactDescription')}
          </p>

          <div className="mt-8 space-y-2 border-t border-ui-border/80 pt-6">
            {contactCards.map((card) => {
              const ContactIcon = CONTACT_ICONS[card.id] ?? CodeXml;
              const isExternal = card.href.startsWith('https://');

              return (
                <Link
                  key={card.id}
                  href={card.href}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  aria-describedby={isExternal ? newTabHintId : undefined}
                  className="portfolio-glass-hover group flex w-full items-center gap-3.5 rounded-ui-md border border-transparent px-3 py-2.5 text-ui-text! no-underline! transition-colors hover:text-ui-text! hover:backdrop-blur-xs focus-visible:outline-offset-2! motion-reduce:transition-none"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui-md bg-ui-accent/10 text-ui-accent transition-colors group-hover:bg-ui-accent/15 motion-reduce:transition-none">
                    {card.id === 'linkedin' ? (
                      <span aria-hidden="true" className="text-sm font-semibold tracking-tight">
                        in
                      </span>
                    ) : (
                      <ContactIcon aria-hidden="true" focusable="false" className="h-4 w-4" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-medium uppercase tracking-[0.1em] text-ui-text-muted">
                      {t(`portfolio.contact.${card.id}`)}
                      <span className="sr-only">:</span>
                    </span>{' '}
                    <span className="mt-0.5 block break-all text-sm font-medium text-ui-text group-hover:text-ui-accent">
                      {card.value}
                    </span>
                  </span>
                  {isExternal && (
                    <ArrowUpRight
                      aria-hidden="true"
                      focusable="false"
                      className="h-4 w-4 shrink-0 text-ui-text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ui-accent motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
                    />
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        <GlassCard>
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

          <form
            className="space-y-4"
            noValidate
            onSubmit={(event) => void handleSubmit(handleContactSubmit)(event)}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <ContactField id={nameFieldId} label={t('home.name')} error={errors.name?.message}>
                <TextInput
                  id={nameFieldId}
                  autoComplete="name"
                  aria-describedby={errors.name ? `${nameFieldId}-error` : undefined}
                  aria-invalid={Boolean(errors.name)}
                  className="portfolio-glass-field mt-2 min-h-11"
                  placeholder={t('home.namePlaceholder')}
                  required
                  {...register('name')}
                />
              </ContactField>
              <ContactField id={emailFieldId} label={t('home.email')} error={errors.email?.message}>
                <TextInput
                  id={emailFieldId}
                  autoComplete="email"
                  aria-describedby={errors.email ? `${emailFieldId}-error` : undefined}
                  aria-invalid={Boolean(errors.email)}
                  className="portfolio-glass-field mt-2 min-h-11"
                  placeholder={t('home.emailPlaceholder')}
                  required
                  type="email"
                  {...register('email')}
                />
              </ContactField>
            </div>
            <ContactField
              id={subjectFieldId}
              label={t('home.subject')}
              error={errors.subject?.message}
            >
              <Dropdown
                id={subjectFieldId}
                aria-describedby={errors.subject ? `${subjectFieldId}-error` : undefined}
                aria-invalid={Boolean(errors.subject)}
                className="portfolio-glass-field mt-2"
                required
                {...register('subject')}
              >
                <DropdownOption value="collaboration">
                  {t('home.subjectCollaboration')}
                </DropdownOption>
                <DropdownOption value="opportunity">{t('home.subjectOpportunity')}</DropdownOption>
                <DropdownOption value="other">{t('home.subjectOther')}</DropdownOption>
              </Dropdown>
            </ContactField>
            <ContactField
              id={messageFieldId}
              label={t('home.message')}
              error={errors.message?.message}
            >
              <TextArea
                id={messageFieldId}
                aria-describedby={errors.message ? `${messageFieldId}-error` : undefined}
                aria-invalid={Boolean(errors.message)}
                className="portfolio-glass-field mt-2 min-h-28"
                placeholder={t('home.messagePlaceholder')}
                required
                rows={4}
                {...register('message')}
              />
            </ContactField>

            <div
              role="status"
              aria-live="polite"
              className={
                draftState
                  ? 'rounded-ui-md border border-ui-accent/25 bg-ui-accent/8 p-3.5 text-sm text-ui-text dark:bg-ui-accent/10'
                  : 'sr-only'
              }
            >
              {draftState && (
                <>
                  <p className="leading-6">{t('home.draftReady', { email: profile.email })}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Button
                      variant="secondary"
                      onClick={() => void handleCopyDraft()}
                      className="min-h-10 px-3.5 text-xs font-medium"
                    >
                      {draftState.copyStatus === 'copied' ? (
                        <Check aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                      ) : (
                        <Copy aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                      )}
                      {t('home.copyMessage')}
                    </Button>
                    {draftState.copyStatus === 'copied' && (
                      <span className="text-xs font-medium text-ui-success">
                        {t('home.messageCopied')}
                      </span>
                    )}
                    {draftState.copyStatus === 'failed' && (
                      <span className="text-xs font-medium text-ui-error">
                        {t('home.copyFailed', { email: profile.email })}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              {canClearForm && (
                <Button
                  variant="secondary"
                  onClick={handleClearForm}
                  className="min-h-11 px-4 text-sm font-medium"
                >
                  <RotateCcw aria-hidden="true" focusable="false" className="h-4 w-4" />
                  {t('home.clearForm')}
                </Button>
              )}
              <Button
                type="submit"
                disabled={isSubmitting}
                className="min-h-11 px-5 text-sm font-medium"
              >
                {t('home.openEmailApp')}
                <Send aria-hidden="true" focusable="false" className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </GlassCard>
      </div>
    </RevealSection>
  );
}
