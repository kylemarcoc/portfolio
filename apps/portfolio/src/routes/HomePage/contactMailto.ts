export type ContactFormValues = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

const SUBJECT_KEYS: Record<string, string> = {
  collaboration: 'home.subjectCollaboration',
  opportunity: 'home.subjectOpportunity',
  other: 'home.subjectOther',
};

export function buildContactMailtoUrl(
  formData: FormData | ContactFormValues,
  translate: (key: string) => string,
  recipient: string,
) {
  const getValue = (key: keyof ContactFormValues) =>
    ('get' in formData ? String(formData.get(key) ?? '') : formData[key]).trim();
  const name = getValue('name');
  const email = getValue('email');
  const subjectKey = getValue('subject') || 'collaboration';
  const subject = translate(SUBJECT_KEYS[subjectKey] ?? SUBJECT_KEYS.collaboration);
  const message = getValue('message');
  const body = `${translate('home.name')}: ${name}\n${translate('home.email')}: ${email}\n\n${message}`;

  return `mailto:${recipient}?subject=${encodeURIComponent(`${subject} — ${name}`)}&body=${encodeURIComponent(body)}`;
}
