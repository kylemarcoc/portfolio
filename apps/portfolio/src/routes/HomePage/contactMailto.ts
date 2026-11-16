export function buildContactMailtoUrl(
  formData: FormData,
  translate: (key: string) => string,
  recipient: string,
) {
  const name = String(formData.get('name') ?? '');
  const email = String(formData.get('email') ?? '');
  const subjectKey = String(formData.get('subject') ?? 'collaboration');
  const subject =
    subjectKey === 'opportunity'
      ? translate('home.subjectOpportunity')
      : subjectKey === 'other'
        ? translate('home.subjectOther')
        : translate('home.subjectCollaboration');
  const message = String(formData.get('message') ?? '');
  const body = `${translate('home.name')}: ${name}\n${translate('home.email')}: ${email}\n\n${message}`;

  return `mailto:${recipient}?subject=${encodeURIComponent(`${subject} — ${name}`)}&body=${encodeURIComponent(body)}`;
}
