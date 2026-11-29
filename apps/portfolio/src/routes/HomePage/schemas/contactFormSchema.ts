import type { FieldErrors, Resolver } from 'react-hook-form';
import { z } from 'zod';

export const CONTACT_FIELD_LIMITS = {
  name: 100,
  email: 254,
  message: 1200,
} as const;

export const CONTACT_SUBJECT_VALUES = ['collaboration', 'opportunity', 'other'] as const;

export type ContactSubject = (typeof CONTACT_SUBJECT_VALUES)[number];

export type ContactTranslateFn = (key: string, options?: Record<string, string | number>) => string;

/** Builds the localized Zod v4 validation schema for the portfolio contact form. */
export function createContactFormSchema(translate: ContactTranslateFn) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, translate('home.validation.nameRequired'))
      .max(
        CONTACT_FIELD_LIMITS.name,
        translate('home.validation.nameMaxLength', { max: CONTACT_FIELD_LIMITS.name }),
      ),
    email: z
      .string()
      .trim()
      .min(1, translate('home.validation.emailRequired'))
      .max(
        CONTACT_FIELD_LIMITS.email,
        translate('home.validation.emailMaxLength', { max: CONTACT_FIELD_LIMITS.email }),
      )
      .pipe(z.email({ error: translate('home.validation.emailInvalid') })),
    subject: z.enum(CONTACT_SUBJECT_VALUES, {
      error: translate('home.validation.subjectRequired'),
    }),
    message: z
      .string()
      .trim()
      .min(1, translate('home.validation.messageRequired'))
      .max(
        CONTACT_FIELD_LIMITS.message,
        translate('home.validation.messageMaxLength', { max: CONTACT_FIELD_LIMITS.message }),
      ),
  });
}

export type ContactFormValues = z.infer<ReturnType<typeof createContactFormSchema>>;

const CONTACT_FIELD_NAMES = new Set<keyof ContactFormValues>([
  'name',
  'email',
  'subject',
  'message',
]);

function isContactFieldName(value: PropertyKey | undefined): value is keyof ContactFormValues {
  return typeof value === 'string' && CONTACT_FIELD_NAMES.has(value as keyof ContactFormValues);
}

/** Creates a typed React Hook Form resolver backed by `createContactFormSchema`. */
export function createContactFormResolver(
  translate: ContactTranslateFn,
): Resolver<ContactFormValues> {
  const schema = createContactFormSchema(translate);

  return (values) => {
    const parsed = schema.safeParse(values);
    if (parsed.success) {
      return {
        values: parsed.data,
        errors: {},
      };
    }

    const errors: FieldErrors<ContactFormValues> = {};
    for (const issue of parsed.error.issues) {
      const fieldName = issue.path[0];
      if (isContactFieldName(fieldName) && !errors[fieldName]) {
        errors[fieldName] = {
          type: issue.code,
          message: issue.message,
        };
      }
    }

    return {
      values: {},
      errors,
    };
  };
}
