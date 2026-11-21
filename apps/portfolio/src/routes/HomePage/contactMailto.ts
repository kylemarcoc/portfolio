export type ContactFormValues = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

export const CONTACT_FIELD_LIMITS = {
  name: 100,
  email: 254,
  message: 1200,
} as const;

export const CONTACT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  formData: FormData | ContactFormValues,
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
  formData: FormData | ContactFormValues,
  translate: (key: string) => string,
  recipient: string,
) {
  return buildContactDraft(formData, translate, recipient).mailtoUrl;
}
