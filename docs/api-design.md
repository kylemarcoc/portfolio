# API design

Keep transport, external contracts, state coordination, and UI presentation
with their respective owners. Apply these conventions to new and substantially
changed operations. Document workspace-specific endpoints, envelopes, and
realtime protocols in each owning `apps/<app>/README.md`.

## Ownership and file layout

| Location                        | Responsibility                                                                                                               |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Feature `api/`                  | Plain functions that build endpoint requests, validate and normalize responses, and translate failures.                      |
| Feature `hooks/`                | Query keys and lifecycle, mutations, and cache updates. Keep reusable key definitions beside the API or hooks.               |
| Feature `schemas/` and `types/` | Runtime schemas and TypeScript contracts. Keep a single contract beside its operation until it needs its own file.           |
| App-local `shared/lib/`         | Feature-independent HTTP configuration when at least two features need the same setup.                                       |
| App and route layer             | Provider setup, page composition, and thin Next.js HTTP adapters. The feature owns the business operation and authorization. |
| Components                      | Render pending, empty, failure, and success states and call typed handlers or hooks.                                         |

This example is a target layout for a growing feature in a Vite workspace.
Create files and folders as responsibilities grow. Next.js workspaces may keep
compact feature-root modules (`actions.ts`, `client.ts`, `schemas.ts`,
`queries.ts`, `service.ts`, `data.ts`, `jobs.ts`).

```text
src/
├── features/users/
│   ├── api/
│   │   ├── get-users.ts
│   │   ├── create-user.ts
│   │   └── user-keys.ts
│   ├── hooks/
│   │   ├── useUsers.ts
│   │   └── useCreateUser.ts
│   ├── schemas/user.schema.ts
│   ├── types/user.types.ts
│   └── index.ts
└── shared/lib/http-client.ts
```

Use descriptive camelCase operation names such as `getUsers`, `updateUser`,
and `deleteUser` in kebab-case files. Use `useSomething.ts` for Vite hooks
and preserve kebab-case filenames where a Next.js workspace adopts them.
Export only externally supported operations, hooks, and types through the
feature entry point. Use direct relative imports internally to avoid barrel
chains and cycles. See
[Architecture](architecture.md#imports-and-cross-feature-communication),
[Feature structure](feature-structure.md#boundaries-and-public-apis), and
[Coding standards](coding-standards.md#naming).

## HTTP clients and API functions

- Use browser `fetch` for HTTP requests unless a workspace explicitly adopts
  another client. Keep a single integration's configuration in its adapter.
  Extract a client instance or helper only when another feature shares the same
  origin and policy. Scope defaults and any interceptor to that client. Avoid
  changing global defaults or adding automatic token refresh or retries to
  every request.
- Use a fixed or validated public API base URL. Respect each app's configured
  deployment base path and keep private integration URLs or credentials in
  server-only configuration. Treat `VITE_*` and `NEXT_PUBLIC_*` values as
  public. See [Architecture](architecture.md#routing-and-deployment) and
  [Security](security.md#secrets-and-deployment).
- Set `Accept` and `Content-Type` according to the endpoint and body. Attach
  bearer credentials only to the intended API origin. Enable cross-origin
  cookies only for a cookie-based API that explicitly supports them. Use a
  separate request with `credentials: 'omit'` and `referrerPolicy: 'no-referrer'`
  (and no app bearer token) for signed storage transfers.
- Type the request and domain result. Build the endpoint path, encode path
  segments, and serialize supported pagination, sorting, and filters in the
  adapter. Scope response normalization to the operation. Handle the actual
  success contract, including an empty body for a `204`. Check `response.ok`
  with `fetch` and translate transport rejections at the adapter boundary.
- Accept and forward an `AbortSignal` for cancellable reads. Pass it through
  each request in a chain. Treat a superseded or aborted result as cancellation
  and suppress stale UI updates. Aborting a browser request does not undo a
  committed write or cancel a queued job. Use operation-specific timeouts
  where there is a latency budget and distinguish deadlines from cancellation.

## Server Actions, Route Handlers, and background jobs

For Next.js App Router apps with server-backed operations:

- **Next.js 16 async request APIs:** `await` `params`, `searchParams`,
  `cookies()`, and `headers()` in Server Components, layouts, metadata helpers,
  and Route Handlers. Start independent server reads concurrently with
  `Promise.all` instead of chaining sequential awaits.
- **Server Actions (`'use server'`):** Validate inputs with the workspace's
  runtime schema library (such as Zod `safeParse`), run server-side
  authorization before reading or mutating data, call targeted `revalidatePath`
  or `revalidateTag` only when cached routes depend on the mutation, and return
  a consistent structured envelope (for example,
  `{ ok: true, data } | { ok: false, error, status }`).
- **HTTP Route Handlers (`src/app/api/**/route.ts`):** Keep route files thin
  and delegate domain operations to the owning feature. Export
  `runtime = 'nodejs'` and `dynamic = 'force-dynamic'` for Node-backed or
  authenticated endpoints, return structured JSON (`{ error }` with an explicit
  HTTP status on failure), and send `Cache-Control: no-store` on private
  responses.
- **Database and storage clients (`@supabase/supabase-js`):** Isolate client
  creation by trust zone—keep browser clients on public publishable keys for
  public realtime or RLS-protected paths, and keep service-role clients behind
  `import 'server-only';` with explicit application-level ownership checks.
  Select explicit columns instead of `select('*')` on sensitive or wide tables.
- **Direct binary/storage transfers:** Authorize short-lived signed upload and
  download URLs on the server, validate the returned signed URL against the
  expected HTTPS storage origin and path in the browser before transferring
  bytes, and verify uploaded file size and format on the server before
  processing.
- **Background jobs (`inngest`):** Persist durable job rows before dispatching
  job events, keep event payloads minimal and free of private document bytes or
  secrets (pass opaque IDs instead), reuse pending jobs safely on retry after
  dispatch failures, wrap each discrete external or database operation in an
  atomic `step.run('stable-id', ...)` call so memoized retries skip completed
  steps cleanly, and guard writes with idempotency keys or record revision
  checks.
- **Realtime adapters:** Isolate browser realtime channel lifecycle inside a
  feature adapter (`api/`), validate incoming Presence/Broadcast messages from
  `unknown` with focused guards before delivering them to hooks, serialize
  channel teardowns before reattaching, and clean up on unmount or page
  lifecycle transitions (`pagehide` / `pageshow`).

## Runtime validation and errors

Read external JSON as `unknown`. Validate required fields before mapping or
using them, especially when a response controls a workflow or file transfer.
Use the workspace's runtime schema library (such as Zod v4) for structured
server boundaries and complex forms, and focused type guards for small contracts
where appropriate. With Zod v4, prefer `safeParse` at user and API boundaries to
handle validation failures explicitly without exception-driven control flow, use
top-level format validators (`z.email()`, `z.uuid()`, `z.url()`—noting `z.uuid()`
enforces strict RFC UUIDs while `z.guid()` matches looser formats) with the
unified `error` option, and keep default unknown-key stripping rather than
`.passthrough()` on untrusted payloads. Infer types from an existing schema
when it owns the contract. Validate at the trusted server entry point even if
client-side checks guide the UI. After a boundary has validated a value, pass
its typed result to consumers. Treat invalid JSON and invalid response shapes as
failures and keep the feature's last confirmed data or draft where helpful. See
[Zod parsing](https://zod.dev/basics).

For example, a feature adapter can parse a finalized document response before
passing it to workflow state:

```ts
import { z } from 'zod';

const finalizedDocumentSchema = z.object({
  documentId: z.uuid(),
  filename: z.string().min(1),
  size: z.number().int().positive(),
});

type FinalizedDocument = z.infer<typeof finalizedDocumentSchema>;

export function parseFinalizedDocument(payload: unknown): FinalizedDocument {
  return finalizedDocumentSchema.parse(payload);
}
```

Translate a thrown schema error to a response validation failure at the adapter
boundary. Keep raw validation issues out of user-facing messages.

For new operations, normalize the failure where transport details are known.
Use a discriminated type for branching on error kind and keep HTTP status and
safe metadata where available. The following target shape can be used as the
payload of a feature error class for rejected promises or a typed result for a
Server Action (while preserving established action envelopes for existing
callers):

```ts
type ApiFailure =
  | { kind: 'authentication' | 'authorization' | 'http'; status: number; retryAfterMs?: number }
  | { kind: 'validation'; source: 'request' | 'response'; status?: number }
  | { kind: 'network' | 'timeout' | 'cancelled' | 'unexpected' };
```

| Failure                                  | Handling                                                                                                                                       |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Cancellation                             | Stop work or ignore its result. Skip error toasts and retries.                                                                                 |
| Network or timeout                       | Keep usable data or inputs. A safe read can use bounded backoff. A timed-out write may already have committed.                                 |
| `400` or `422` validation                | Show safe field or operation feedback when the endpoint identifies a validation failure. Retry after correcting the input.                     |
| `401` authentication                     | Handle missing or expired credentials in the owning session flow. Stop protected polling or fetching and prompt for a new session when needed. |
| `403` authorization                      | Show access denied or the endpoint's documented equivalent. Avoid retrying with unchanged permissions.                                         |
| `404` missing resource                   | Show the resource's missing state. Treat it as empty only when the endpoint explicitly defines that meaning.                                   |
| `409` conflict                           | Refresh or reconcile the current revision before retrying where the operation uses version checks.                                             |
| `429` or transient `5xx`                 | Honor `Retry-After` when present. Use bounded backoff only when the operation is safe to repeat. Keep other `5xx` failures visible.            |
| Malformed response or unexpected failure | Show a safe generic message. Record sanitized diagnostic context and avoid automatic retries for a contract error.                             |

Parse `Retry-After` as seconds or an HTTP date. If the requested wait exceeds
the retry budget, stop automatic retries and let the UI tell the user when to
try again. Put retry policy at one layer to avoid multiplying attempts. Log
safe operation names, status, or approved request identifiers. Keep raw error
objects, headers, response bodies, bearer tokens, signed URLs, and private
content out of user messages and logs. See
[HTTP Retry-After semantics](https://www.rfc-editor.org/rfc/rfc9110.html#name-retry-after).

## Queries and request lifetime

Prefer **TanStack Query v5** as the default for cached client-side queries when
a feature reads HTTP endpoints. Add `@tanstack/react-query` to the owning
workspace only when adopting it, and keep its query cache authoritative without
mirroring responses into Zustand, Redux, or Context. In Redux-centric apps that
retain Redux Toolkit, **RTK Query** is a valid alternative—avoid caching the
same server resource in both TanStack Query and RTK Query without a deliberate
reason. Apps that use uncached Server Actions, polling loops, or realtime
channels may keep those patterns when they fit the feature. See
[State management](state-management.md#server-state) for cache ownership and
when to use a local editable snapshot.

- Use a serializable key such as `['users', 'list', { page, sort, search }]`.
  Include every normalized input that affects the result, including a nonsecret
  scope for private data. Give detail, list, and infinite results distinct keys.
  Reuse a common prefix for targeted invalidation when several consumers need
  it. Subscribers to the same key in the same `QueryClient` can share an
  in-flight read. Consider explicit deduplication outside Query only when
  repeated equivalent requests cause measurable work and can share a lifetime.
- Choose `staleTime` for freshness and `gcTime` for inactive retention. Review
  refetch on mount, focus, and reconnect against the freshness requirement.
  Keep these settings separate from HTTP caching. For thrown failures, use
  `retry` and `retryDelay` when a read needs a status-aware retry policy. See
  [Query defaults](https://tanstack.com/query/v5/docs/framework/react/guides/important-defaults)
  and [query retries](https://tanstack.com/query/v5/docs/framework/react/guides/query-retries).
- Gate conditional or dependent reads with `enabled` or `skipToken` until
  their inputs exist. Distinguish waiting for input, first loading, successful
  empty results, and failures. Preserve usable data during background refetch
  and surface a refresh failure where it affects the user.
- For numbered pagination, send the page to the API and key each result by
  page. For append-style pagination, use `useInfiniteQuery` with
  `initialPageParam`, `pageParam`, and `getNextPageParam`. Keep filters and sort
  in the collection key. Gate load-more while a fetch is active and stop when
  there is no next page. See
  [infinite queries](https://tanstack.com/query/v5/docs/framework/react/guides/infinite-queries).

This example shows a typed Fetch operation paired with a TanStack Query hook.
The operation validates a minimal response shape from `unknown` and the hook
forwards TanStack Query's cancellation signal to Fetch. This example disables
retries until an endpoint-specific error policy is defined:

```ts
import { useQuery } from '@tanstack/react-query';

type User = { id: number; name: string };
type UserFilters = { page: number; sort: 'name' | 'newest'; search: string };
const userListKey = ['users', 'list'] as const;

function isUser(value: unknown): value is User {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'number' &&
    'name' in value &&
    typeof value.name === 'string'
  );
}

export async function getUsers(
  baseUrl: string,
  filters: UserFilters,
  signal: AbortSignal,
): Promise<User[]> {
  const params = new URLSearchParams({
    page: String(filters.page),
    sort: filters.sort,
    search: filters.search,
  });
  const response = await fetch(`${baseUrl}/users?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) {
    throw new Error(`User request failed (${response.status}).`);
  }
  const data: unknown = await response.json();
  if (!Array.isArray(data) || !data.every(isUser)) {
    throw new Error('The user list response is invalid.');
  }
  return data;
}

export function useUsers(baseUrl: string, filters: UserFilters) {
  return useQuery({
    queryKey: [...userListKey, filters],
    queryFn: ({ signal }) => getUsers(baseUrl, filters, signal),
    retry: false,
  });
}
```

## Mutations and concurrent writes

- Keep create, update, and delete requests in plain operations. Wrap client
  HTTP writes in `useMutation` when using TanStack Query, or call the
  workspace's Server Action or HTTP contract in Next.js apps. Keep feature
  cache reconciliation in the hook and success or error presentation in the
  caller.
- On success, use `setQueryData` for an exact record when the response is
  authoritative. Invalidate only affected list or detail keys when the server
  needs to recalculate results, including list membership and sort order.
  After a delete, stop reading the removed detail and refresh affected lists.
  Return the invalidation promise if pending UI must cover the refetch. See
  [mutation invalidation](https://tanstack.com/query/v5/docs/framework/react/guides/invalidations-from-mutations).
- Disable duplicate submissions while a write is pending and preserve input
  on failure. Use server-side idempotency or revision checks where duplicate
  delivery or concurrent writes matter. Retry a write only when its contract
  makes replay safe. Reconcile ambiguous timeouts with the server before
  retrying.
- Use optimistic changes only for predictable, reversible writes where faster
  feedback matters. Cancel overlapping reads, capture prior cache data, and
  roll back only the failed write. Serialize competing writes to the same item
  or use a per-write rollback so an older failure cannot undo newer work.
  Revalidate affected data after settlement. See
  [optimistic updates](https://tanstack.com/query/v5/docs/framework/react/guides/optimistic-updates).

Continuing the example, the feature hook accepts a typed operation that
validates the create response. The write invalidates user lists only:

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';

type CreateUser = (input: { name: string }) => Promise<User>;

export function useCreateUser(createUser: CreateUser) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userListKey }),
  });
}
```

## Authentication and security

Follow the owning app's session mechanism (documented in its
`apps/<app>/README.md`). For protected operations, verify credentials, scope,
and expiry on the server, define session expiry recovery, and stop obsolete
reads under an expired session. Frontend access checks guide the UI;
authorization belongs at each server entry point or the service it calls. See
[Security](security.md#authentication-and-authorization) and
[session state](state-management.md#persistence-and-session-boundaries).

If an endpoint uses cookies, follow its same-origin credential policy and apply
server-side CSRF protection for state-changing requests. Use appropriate
`SameSite` settings and origin checks or CSRF tokens as required by the
endpoint. Review framework protections independently for Server Actions and
Route Handlers. See
[Next.js data security](https://nextjs.org/docs/app/guides/data-security).

## Testing

Colocate operation tests. Stub the remote boundary and assert endpoint inputs,
normalized outputs, transport and HTTP failures, malformed data, and
cancellation. Use a fresh `QueryClient` (with `retry: false` for non-retry
scenarios) for TanStack Query hook or UI tests and cover observable query
states, mutation invalidation, duplicate-submit protection, and rollback when
used. Test request contracts and outcomes without tying the suite to private
client details. See [Testing strategy](testing-strategy.md).

## Incremental adoption and open decisions

Keep existing contracts and cover them with tests when migrating a touched
operation. Reuse the owning workspace's dependencies. Add shared infrastructure
or a new library only when a concrete need justifies it. Keep error
translation feature-local until multiple consumers need the same typed
contract.
