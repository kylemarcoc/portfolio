# API design

Keep transport, external contracts, state coordination, and UI presentation
with their respective owners. Apply the following conventions to new and
substantially changed operations. See [Portfolio](#portfolio),
[Storefront](#storefront), and [Sanitiser](#sanitiser) for current contracts
and exceptions.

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
Create files and folders as responsibilities grow. The sanitiser keeps its
existing workflow client and server module layout.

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
and `deleteUser` in kebab-case files. Use `useSomething.ts` for new Vite hooks
and preserve the sanitiser's kebab-case filenames. Export only externally
supported operations, hooks, and types through the feature entry point. Use
direct relative imports internally to avoid barrel chains and cycles. See
[Architecture](architecture.md#imports-and-cross-feature-communication),
[Feature structure](feature-structure.md#boundaries-and-public-apis), and
[Coding standards](coding-standards.md#naming).

## HTTP clients and API functions

- Use Axios in the storefront and Fetch in the sanitiser. Keep a single
  integration's configuration in its adapter. Extract a client instance or
  helper only when another feature shares the same origin and policy. Scope
  defaults and any interceptor to that client. Avoid changing global defaults
  or adding automatic token refresh or retries to every request.
- Use a fixed or validated public API base URL. Preserve the sanitiser's
  deployment base path and keep private integration URLs or credentials in
  server-only configuration. Treat `VITE_*` and `NEXT_PUBLIC_*` values as public.
  See [Architecture](architecture.md#routing-and-deployment) and
  [Security](security.md#secrets-and-deployment).
- Set `Accept` and `Content-Type` according to the endpoint and body. Attach
  bearer credentials only to the intended API origin. Enable cross-origin
  cookies only for a cookie-based API that explicitly supports them. Use a
  separate request with `credentials: 'omit'` and no app bearer for signed
  storage transfers.
- Type the request and domain result. Build the endpoint path, encode path
  segments, and serialize supported pagination, sorting, and filters in the
  adapter. Scope response normalization to the operation. Handle the actual
  success contract, including an empty body for a `204`. Check `response.ok`
  with Fetch and translate Axios rejections at the adapter boundary.
- Accept and forward an `AbortSignal` for cancellable reads. Pass it through
  each request in a chain. Treat a superseded or aborted result as cancellation
  and suppress stale UI updates. Aborting a browser request does not undo a
  committed write or cancel a queued job. Use operation-specific timeouts
  where there is a latency budget and distinguish deadlines from cancellation.
  See [Axios cancellation](https://axios.rest/pages/advanced/cancellation).

## Runtime validation and errors

Read external JSON as `unknown`. Validate required fields before mapping or
using them, especially when a response controls a workflow or file transfer.
Use Zod 4 in the sanitiser and focused guards for storefront contracts where
they suffice. Infer types from an existing schema when it owns the contract.
Validate at the trusted server entry point even if client-side checks guide
the UI. After a boundary has validated a value, pass its typed result to
consumers. Treat invalid JSON and invalid response shapes as failures and keep
the feature's last confirmed data or draft where helpful. See [Zod parsing](https://zod.dev/basics).

For example, a sanitiser adapter can parse the finalized document response
before passing it to the workflow.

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

Translate a thrown schema error to a response validation failure at the
adapter boundary. Keep raw validation issues out of user-facing messages.

For new operations, normalize the failure where transport details are known.
Use a discriminated type for branching on error kind and keep HTTP status and
safe metadata where available. The following target shape can be used as the
payload of a feature error class for rejected promises or a typed result for a
Server Action. Keep the sanitiser's existing action envelope for its callers.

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

Storefront uses TanStack Query v5. Keep its query cache authoritative and
use the established workflow polling and Server Actions in the sanitiser.
RTK Query has no app integration here. See
[State management](state-management.md#server-state) for cache ownership and
when to use a local editable snapshot.

- Use a serializable key such as `['users', 'list', { page, sort, search }]`.
  Include every normalized input that affects the result, including a nonsecret
  scope for private data. Give detail, list, and infinite results distinct keys.
  Reuse a common prefix for targeted invalidation when several consumers need
  it. Subscribers to the same key in the same QueryClient can share an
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

This example shows a hypothetical storefront endpoint. The caller supplies the
configured Axios instance. The operation validates a minimal response and the
hook passes TanStack Query's cancellation signal through to Axios. This example
disables retries until an endpoint-specific error policy is defined.

```ts
import { useQuery } from '@tanstack/react-query';
import type { AxiosInstance } from 'axios';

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
  http: AxiosInstance,
  filters: UserFilters,
  signal: AbortSignal,
): Promise<User[]> {
  const { data } = await http.get<unknown>('/users', { params: filters, signal });
  if (!Array.isArray(data) || !data.every(isUser)) {
    throw new Error('The user list response is invalid.');
  }
  return data;
}

export function useUsers(http: AxiosInstance, filters: UserFilters) {
  return useQuery({
    queryKey: [...userListKey, filters],
    queryFn: ({ signal }) => getUsers(http, filters, signal),
    retry: false,
  });
}
```

## Mutations and concurrent writes

- Keep create, update, and delete requests in plain operations. Wrap storefront
  writes in `useMutation`. In the sanitiser use the existing Server Action or
  HTTP contract. Keep feature cache reconciliation in the hook and success or
  error presentation in the caller.
- On success, use `setQueryData` for an exact record when the response is
  authoritative. Invalidate only affected list or detail keys when the server
  needs to recalculate results, including list membership and sort order.
  After a delete, stop reading the removed detail and refresh affected lists.
  Return the invalidation promise if pending UI must cover the refetch. See
  [mutation invalidation](https://tanstack.com/query/v5/docs/framework/react/guides/invalidations-from-mutations).
- Disable duplicate submissions while a write is pending and preserve input
  on failure. Use server-side idempotency or revision checks where duplicate
  delivery or concurrent writes matter. Retry a write only when its contract
  makes replay safe. Reconcile ambiguous timeouts with the server before retrying.
- Use optimistic changes for predictable, reversible writes where the faster
  feedback matters. Cancel overlapping reads, capture prior cache data, and
  roll back only the failed write. Serialize competing writes to the same
  item or use a per-write rollback so an older failure cannot undo newer work.
  Revalidate affected data after settlement. See
  [optimistic updates](https://tanstack.com/query/v5/docs/framework/react/guides/optimistic-updates).

Continuing the example, the feature hook accepts a typed operation that
validates the create response. The write invalidates user lists only.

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

Follow the owning app's session mechanism. Storefront's DummyJSON demo sends
public requests. The sanitiser authenticates protected operations with its
in-memory session bearer and checks scope and expiry on the server. For new
protected operations, define session expiry recovery and stop obsolete reads
under the old session. Frontend access checks guide the UI. Authorization
belongs at each server entry point or the service it calls. See
[Security](security.md#authentication-and-authorization) and
[session state](state-management.md#persistence-and-session-boundaries).

If a future endpoint uses cookies, follow its same-origin credential policy
and apply server-side CSRF protection for state-changing requests. Use
appropriate `SameSite` settings and origin checks or CSRF tokens as required by
the endpoint. Review the framework protections independently for Server
Actions and Route Handlers. See
[Next.js data security](https://nextjs.org/docs/app/guides/data-security).

## Testing

Colocate operation tests. Stub the remote boundary and assert endpoint inputs,
normalized outputs, transport and HTTP failures, malformed data, and
cancellation. Use a fresh QueryClient for hook or UI tests and cover observable
query states, mutation invalidation, duplicate-submit protection, and rollback
when used. Test request contracts and outcomes without tying the suite to
interceptor order or other private client details. See
[Testing strategy](testing-strategy.md), the
[cart adapter tests](../apps/storefront/src/features/cart/api/cartApi.test.ts),
and [workflow client tests](../apps/sanitiser/src/features/workflow/client.test.ts).

## Portfolio

The portfolio's contact form opens a prefilled email using a `mailto:` link.
See [Portfolio state](state-management.md#portfolio).

Tic Tac Toe connects directly from the browser through its
[Supabase Realtime adapter](../apps/portfolio/src/features/tic-tac-toe/api/supabase-realtime.ts).
Lobby Presence lists public rooms while the host is waiting for another player.
Room Presence tracks connected players, and Broadcast sends moves, new rounds,
profile updates, and state snapshots. The adapter parses incoming Presence
and Broadcast payloads with the feature's
[protocol guards](../apps/portfolio/src/features/tic-tac-toe/utils/online-protocol.ts)
before handing them to the game hook. The hook owns room and lobby connection
lifetimes. See [State management](state-management.md#portfolio) and
[Security](security.md#portfolio-realtime).

## Storefront

The [cart API adapter](../apps/storefront/src/features/cart/api/cartApi.ts) uses
Axios to read DummyJSON carts as `unknown`, validates required payload shapes at
the transport boundary, and normalizes their products into catalog items with
documented defaults for optional demo fields. `GET /carts` is a demo catalog
source. A non-cancelled fetch or validation failure logs sanitized metadata
through `getSafeErrorSummary` and returns an empty array, which is a successful
empty result for TanStack Query. Demo mutations call `POST /carts/add` and
`DELETE /carts/{cartId}` and validate that responses are non-null objects. The
visible cart applies the [local fallbacks](state-management.md#storefront) when
these requests fail. The
[catalog query](../apps/storefront/src/features/cart/hooks/useCartCatalog.ts)
uses `['dummyjson-carts']`, forwards TanStack Query's `AbortSignal` to
`cartApi.getAllCarts` (which propagates cancellation before the fallback), and
uses a 60-second freshness window. The
[provider](../apps/storefront/src/app/providers/AppProviders.tsx) retries thrown
query failures once and disables refetch on window focus. The empty catalog
fallback bypasses those retries. The
[mutation hooks](../apps/storefront/src/features/cart/hooks/useCartMutations.ts)
delegate writes to the same adapter, coordinated by
[useCartWorkflow](../apps/storefront/src/features/cart/hooks/useCartWorkflow.ts).
The demo writes update the local cart and leave the catalog cache alone.

## Sanitiser

[Server Actions](../apps/sanitiser/src/features/workflow/actions.ts) handle
session creation, document or session removal, analysis, review updates,
approval, and job polling. They validate inputs with shared Zod schemas and
return `{ ok: true, data }` or `{ ok: false, error, status }`. They use an
in-process `Request` adapter to share authorization and validation with the
HTTP handlers. The browser uses [client.ts](../apps/sanitiser/src/features/workflow/client.ts)
to call actions and handle file transfers.

The Node.js [HTTP routes](../apps/sanitiser/src/app/api) mount under
`/portfolio/sanitiser/api/`.

| Method and path relative to the API root           | Contract                                                             |
| -------------------------------------------------- | -------------------------------------------------------------------- |
| `POST v1/sessions/{sessionId}/documents`           | Prepare a signed, insert-only upload, then finalize the uploaded PDF |
| `GET v1/sessions/{sessionId}/pages/{pageNumber}`   | Return a short-lived signed URL for an available page preview        |
| `GET v1/sessions/{sessionId}/export?jobId={jobId}` | Return a short-lived signed URL for the current approved export      |
| `GET`, `POST`, `PUT inngest`                       | Serve the signed Inngest webhook                                     |

Session routes use bearer authorization and return JSON, including
`{ error }` with an HTTP status on failure. The browser translates HTTP and
action failures to `SanitiserApiError` with a status, validates file-transfer
JSON payloads with Zod, and checks signed Storage URLs and the expected export
route before transferring files or sending credentials. Private reads are
uncached and the session routes use `Cache-Control: no-store`. PDF and image
bytes move directly between the browser and private storage over signed URLs.
Preview requests forward cancellation across both HTTP requests. Cancelling
job polling stops the wait and ignores an in-flight Server Action result. See
[Security](security.md#sanitiser-session-and-file-ownership) for token and storage
rules.

Analysis and export persist a job before sending an Inngest event. The browser
polls the job by ID. A retry after an event delivery failure reuses the pending
job, and job completion is idempotent. A superseded review cannot obtain a new
export download URL. See the [job implementation](../apps/sanitiser/src/features/workflow/jobs.ts)
and [state transitions](../apps/sanitiser/supabase/schema.sql).

## Incremental adoption and open decisions

Keep existing contracts and cover them with tests when migrating a touched
operation. Reuse the owning workspace's dependencies. Add shared infrastructure
or a new library only when a concrete need justifies it.

- **Demo failure policy.** [cartApi.ts](../apps/storefront/src/features/cart/api/cartApi.ts)
  and [useCartWorkflow.ts](../apps/storefront/src/features/cart/hooks/useCartWorkflow.ts)
  now log sanitized `getSafeErrorSummary` metadata (`name`, `status`, `code`),
  validate responses from `unknown`, and propagate query cancellation before
  the fallback. Non-cancelled catalog failures still convert to an empty array
  for the demo; expose a distinct contract failure state if the storefront
  requirements change.
- **Single-key catalog read.** The catalog query uses `['dummyjson-carts']` for
  one full demo catalog response. Introduce structured keys when the API serves
  separate filters, pages, or details. See the
  [catalog hook](../apps/storefront/src/features/cart/hooks/useCartCatalog.ts).

Before expanding the API surface, decide whether the storefront should expose
catalog failures separately and set freshness, retry, and refetch policy for
any new endpoints. Keep error translation feature-local until multiple
consumers need the same typed contract. The existing transports, authentication,
and sanitiser response envelopes can serve the current workflows.
