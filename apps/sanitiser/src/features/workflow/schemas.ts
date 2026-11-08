import { z } from 'zod';

export const modeSchema = z.object({ mode: z.enum(['anonymisation', 'redaction']) });
export const sessionSchema = z.object({
  sessionId: z.uuid(),
  token: z
    .string()
    .regex(/^[A-Za-z0-9_-]{32,}$/)
    .max(128),
});
export const reviewSchema = sessionSchema.extend({
  revision: z.number().int().nonnegative(),
  findings: z.array(
    z.object({
      id: z.string().min(1).max(200),
      replacement: z
        .string()
        .max(120)
        .refine((value) => value.trim().length > 0),
      status: z.enum(['selected', 'unselected', 'excluded']),
    }),
  ),
});
export const approvalSchema = sessionSchema.extend({
  revision: z.number().int().nonnegative(),
  confirmed: z.literal(true),
});
export const jobSchema = sessionSchema.extend({ jobId: z.uuid() });
