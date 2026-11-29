# Zod Guardrails

## Scope and ownership

Zod owns **runtime schema validation, boundary parsing, and schema-derived TypeScript types** across untrusted or external inputs: API responses, form inputs, URL search params, `localStorage` data, and public runtime environment config. Keep schemas pure—never import React hooks, stores, or network clients inside schema modules.

## Guardrails

### Do

- **Parse at every untrusted boundary** (`safeParse` or boundary `parse`) instead of trusting external JSON with `as` type assertions.
- **Derive TypeScript types from schemas** with `z.infer<typeof Schema>` (and `z.input` / `z.output` when transforms change types) so runtime checks and static types cannot drift.
- **Place schemas in their owning boundary:** form validation schemas in `features/<feature>/schemas/` (or slice `model/`), and API response schemas in `api/schemas/` or `features/<feature>/schemas/` ([Project architecture](../../.agents/skills/react-web-engineering/references/project-architecture.md#standard-folder-locations)). When a tiny standalone module co-locates its schema and client, keep the schema definition itself free of side effects.
- **Handle parse failures explicitly—never mask them silently.** Reject malformed API responses instead of falling back to `?? []` or mock defaults, and surface sanitized boundary errors without crashing unexpectedly or exposing stack traces, internal URLs, tokens, or PII.
- **Validate public client env vars and browser storage at boundaries:** parse public client env vars (`import.meta.env` / `VITE_*`) once at startup so missing public config fails fast (never declare server secrets in client schemas), and parse `localStorage`/`sessionStorage` via `safeParse` wrapped in `try/catch` to handle `DOMException` (quota exceeded or restricted storage) safely.
- **Use precise schema combinators and safe coercions:** prefer `z.discriminatedUnion` over `z.union` for tagged variants, use `z.strictObject(...)` when unknown keys must be rejected, use Zod v4's `z.stringbool()` for env/query booleans instead of `z.coerce.boolean()` (which coerces `"false"` to `true`), and guard empty strings `""` before `z.coerce.number()` (which coerces `""` to `0`).
- **Match the installed Zod major version** in the repository's lockfile (e.g., Zod v4 top-level string validators such as `z.email()` / `z.url()` vs Zod v3 `z.string().email()`).

### Don't

- **Never use deprecated Zod v3 string-method or v4-compat APIs when targeting Zod v4+:** prefer top-level `z.email()`, `z.url()`, `z.jwt()`, `z.base64()` over `@deprecated` `.string().email()` / `.string().url()`, use `z.treeifyError(err)` over `@deprecated` `err.format()` / `err.flatten()`, and use `z.ZodType` over `@deprecated` `z.ZodSchema` / `z.Schema`.
- **Never use `z.coerce.boolean()` on string env vars or URL params** (`Boolean("false")` evaluates to `true`—use `z.stringbool()`).
- **Never use `.passthrough()` or `z.any()` lazily** on security-sensitive inputs or redirects—keep fields explicit.
- **Never duplicate separate `interface Foo` and `const fooSchema`** for the same contract.
- **Never rely on client-side Zod validation alone for security or authorization**—server validation and authorization remain authoritative ([React Web Security](../../.agents/skills/react-web-security/SKILL.md)).

## Minimal patterns

### Pure contract schemas, `z.infer`, and `safeParse` boundary helper

```ts
import { z } from 'zod';

export const profileResponseSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().trim().min(2).max(80),
  email: z.email(),
  marketingOptIn: z.boolean(),
});

export type Profile = z.infer<typeof profileResponseSchema>;

export const profileFormSchema = profileResponseSchema.pick({
  displayName: true,
  marketingOptIn: true,
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export function parseProfileResponse(payload: unknown): Profile {
  const result = profileResponseSchema.safeParse(payload);
  if (!result.success) {
    throw new Error('Invalid profile response shape', { cause: result.error });
  }
  return result.data;
}
```

### Startup public env and safe `localStorage` parsing

```ts
import { z } from 'zod';

const publicEnvSchema = z.object({
  VITE_API_BASE_URL: z.url(),
});

export function parsePublicEnv(rawEnv: unknown) {
  const result = publicEnvSchema.safeParse(rawEnv);
  if (!result.success) {
    throw new Error('Missing or invalid public client environment configuration');
  }
  return result.data;
}

export function readValidatedStorage<T>(
  storage: Pick<Storage, 'getItem'>,
  key: string,
  schema: z.ZodType<T>,
): T | null {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return null;
    const parsedJson: unknown = JSON.parse(raw);
    const result = schema.safeParse(parsedJson);
    return result.success ? result.data : null;
  } catch (error) {
    if (error instanceof DOMException || error instanceof SyntaxError) {
      return null;
    }
    throw error;
  }
}

export function writeValidatedStorage<T>(
  storage: Pick<Storage, 'setItem'>,
  key: string,
  value: T,
  schema: z.ZodType<T>,
): boolean {
  const parsed = schema.safeParse(value);
  if (!parsed.success) return false;
  try {
    storage.setItem(key, JSON.stringify(parsed.data));
    return true;
  } catch (error) {
    if (error instanceof DOMException) return false;
    throw error;
  }
}
```

## Verification and references

- Unit-test schema boundaries with valid inputs, edge lengths/formats, malformed API payloads, and unexpected types (`null`, missing required fields).
- Verify form validation integration with [React Hook Form](react-hook-form.md) and external API, Realtime, URL, and Web Storage parsing.
- Skill references: [Project architecture](../../.agents/skills/react-web-engineering/references/project-architecture.md#standard-folder-locations), [Dependency versions](../../.agents/skills/react-web-engineering/references/dependency-versions.md), [React Web Security](../../.agents/skills/react-web-security/SKILL.md).
- Maintainer docs: [Zod documentation](https://zod.dev/), [Zod releases](https://github.com/colinhacks/zod/releases).
