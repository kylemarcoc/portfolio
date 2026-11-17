export type ContactFormValues = {
  name: string;
  email: string;
  subject: string;
  message: string;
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
  const subject =
    subjectKey === 'opportunity'
      ? translate('home.subjectOpportunity')
      : subjectKey === 'other'
        ? translate('home.subjectOther')
        : translate('home.subjectCollaboration');
  const message = getValue('message');
  const body = `${translate('home.name')}: ${name}\n${translate('home.email')}: ${email}\n\n${message}`;

  return `mailto:${recipient}?subject=${encodeURIComponent(`${subject} — ${name}`)}&body=${encodeURIComponent(body)}`;
}
