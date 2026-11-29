import { z } from 'zod';

const publicEnvSchema = z.object({
  BASE_URL: z.string().min(1).startsWith('/'),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/** Validates public client environment configuration and normalizes `BASE_URL` with a trailing slash. */
export function parsePublicEnv(rawEnv: unknown): PublicEnv {
  const result = publicEnvSchema.safeParse(rawEnv);
  if (!result.success) {
    throw Object.assign(new Error('Invalid public client environment configuration'), {
      cause: result.error,
    });
  }

  return {
    BASE_URL: result.data.BASE_URL.endsWith('/')
      ? result.data.BASE_URL
      : `${result.data.BASE_URL}/`,
  };
}

export const publicEnv = parsePublicEnv(import.meta.env);
