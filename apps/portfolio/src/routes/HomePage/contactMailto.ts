import { CONTACT_FIELD_LIMITS, type ContactFormValues } from './schemas/contactFormSchema';

export { CONTACT_FIELD_LIMITS, type ContactFormValues };

export type ContactDraftInput = {
  readonly [Key in keyof ContactFormValues]: string;
};

const SUBJECT_KEYS: Record<string, string> = {
  collaboration: 'home.subjectCollaboration',
  opportunity: 'home.subjectOpportunity',
  other: 'home.subjectOther',
};

export type ContactDraft = {
  recipient: string;
  subject: string;
  body: string;
  mailtoUrl: string;
  clipboardText: string;
};

export function buildContactDraft(
  formData: FormData | ContactDraftInput,
  translate: (key: string) => string,
  recipient: string,
): ContactDraft {
  const getValue = (key: keyof ContactFormValues) =>
    ('get' in formData ? String(formData.get(key) ?? '') : formData[key]).trim();
  const name = getValue('name');
  const email = getValue('email');
  const subjectKey = getValue('subject') || 'collaboration';
  const subjectLabel = translate(SUBJECT_KEYS[subjectKey] ?? SUBJECT_KEYS.collaboration);
  const message = getValue('message');
  const subject = `${subjectLabel} — ${name}`;
  const body = `${translate('home.name')}: ${name}\n${translate('home.email')}: ${email}\n\n${message}`;
  const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const clipboardText = `${translate('home.draftTo')}: ${recipient}\n${translate('home.subject')}: ${subject}\n\n${body}`;

  return {
    recipient,
    subject,
    body,
    mailtoUrl,
    clipboardText,
  };
}

export function buildContactMailtoUrl(
  formData: FormData | ContactDraftInput,
  translate: (key: string) => string,
  recipient: string,
) {
  return buildContactDraft(formData, translate, recipient).mailtoUrl;
}
