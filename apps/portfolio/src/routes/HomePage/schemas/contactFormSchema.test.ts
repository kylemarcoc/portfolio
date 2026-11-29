import { describe, expect, it } from 'vitest';
import i18n from '@/app/i18n';
import {
  CONTACT_FIELD_LIMITS,
  createContactFormResolver,
  createContactFormSchema,
  type ContactFormValues,
} from './contactFormSchema';

const translateEn = (key: string, options?: Record<string, string | number>) =>
  i18n.t(key, { ...options, lng: 'en' });

const translateFil = (key: string, options?: Record<string, string | number>) =>
  i18n.t(key, { ...options, lng: 'fil' });

describe('contactFormSchema', () => {
  it('trims valid inputs and preserves supported subject values', () => {
    const schema = createContactFormSchema(translateEn);
    const parsed = schema.safeParse({
      name: '  Ana Cruz  ',
      email: '  ana@example.com  ',
      subject: 'opportunity',
      message: '  Hello there!  ',
    });

    expect(parsed).toEqual({
      success: true,
      data: {
        name: 'Ana Cruz',
        email: 'ana@example.com',
        subject: 'opportunity',
        message: 'Hello there!',
      },
    });
  });

  it('produces localized required, format, and max-length errors in English and Filipino', async () => {
    const enResolver = createContactFormResolver(translateEn);
    const filResolver = createContactFormResolver(translateFil);

    const emptyValues = {
      name: '   ',
      email: '   ',
      subject: '' as ContactFormValues['subject'],
      message: '   ',
    };

    const enEmptyResult = await enResolver(emptyValues, undefined, {
      fields: {},
      shouldUseNativeValidation: false,
    });
    expect(enEmptyResult.errors.name?.message).toBe('Enter your name.');
    expect(enEmptyResult.errors.email?.message).toBe('Enter your email address.');
    expect(enEmptyResult.errors.subject?.message).toBe('Choose a subject.');
    expect(enEmptyResult.errors.message?.message).toBe('Enter a message.');

    const filEmptyResult = await filResolver(emptyValues, undefined, {
      fields: {},
      shouldUseNativeValidation: false,
    });
    expect(filEmptyResult.errors.name?.message).toBe('Ilagay ang iyong pangalan.');
    expect(filEmptyResult.errors.email?.message).toBe('Ilagay ang iyong email address.');
    expect(filEmptyResult.errors.subject?.message).toBe('Pumili ng paksa.');
    expect(filEmptyResult.errors.message?.message).toBe('Ilagay ang iyong mensahe.');

    const invalidFormatAndLengthResult = await enResolver(
      {
        name: 'n'.repeat(CONTACT_FIELD_LIMITS.name + 1),
        email: 'a@b@c.com',
        subject: 'collaboration',
        message: 'm'.repeat(CONTACT_FIELD_LIMITS.message + 1),
      },
      undefined,
      { fields: {}, shouldUseNativeValidation: false },
    );
    expect(invalidFormatAndLengthResult.errors.name?.message).toBe(
      `Name must be ${CONTACT_FIELD_LIMITS.name} characters or fewer.`,
    );
    expect(invalidFormatAndLengthResult.errors.email?.message).toBe('Enter a valid email address.');
    expect(invalidFormatAndLengthResult.errors.message?.message).toBe(
      `Message must be ${CONTACT_FIELD_LIMITS.message} characters or fewer.`,
    );
  });
});
