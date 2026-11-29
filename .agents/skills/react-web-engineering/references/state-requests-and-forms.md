# State, requests, and forms

| Value                                                       | Usual owner                                                                                        |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| State for one component or a closely related subtree        | React component state or a reducer                                                                 |
| Filters or navigation state that needs a shareable URL      | Router and URL search params                                                                       |
| Shared client state across independent consumers            | Zustand when shared state is warranted (or Redux Toolkit when established)                         |
| Remote reads, freshness, and mutation-related cache updates | TanStack Query, RTK Query when Redux is used, or the framework's established server-data mechanism |
| Unsaved form inputs, validation, and submission state       | React Hook Form                                                                                    |
| Runtime contract validation at untrusted boundaries         | Zod when runtime schema validation fits the project                                                |
| Request execution, cancellation, and HTTP error mapping     | Axios when used as the transport                                                                   |

Give a value one owner. For example, an edit form can initialize from a query
result, hold its own draft, then commit via a mutation. Decide how refetched
defaults interact with dirty fields before adding a reset. Update the query
cache or invalidate the affected keys after success.

## Integrate an API-backed screen

1. Check the endpoint contract against the schema, generated client, or server
   handler. Confirm request shapes, successful responses, and errors the UI can
   act on. Reuse the app's request client and error mapping.
2. Identify which screens read the data before wiring a mutation. Use the
   established query keys to update data the response supplies or invalidate
   affected queries, including lists or summaries that depend on the change.
3. Verify initial loading, empty results, and recovery from a failed read.
   Where the app keeps data visible during a background refresh, check that a
   failed refresh preserves that data and surfaces the failure as intended.
   For writes, verify that a rejected save preserves the draft and that a
   successful save updates the affected views.

For a profile editor, check that saving a display name updates both the
settings screen and the header. Check that a rejected save leaves the edited
name in the form and shows the server error in the appropriate place.

## Zustand

Subscribe to the specific values and actions a component uses. When combining
values, use `useShallow` only where shallow equality represents the intended
change boundary. Keep store updates immutable and avoid mirroring query caches
or form drafts. For SSR, verify per-request store isolation and consistent
hydration using the chosen framework's integration.
[Zustand selectors and useShallow](https://zustand.docs.pmnd.rs/learn/guides/prevent-rerenders-with-use-shallow)

## TanStack Query and Axios

- Include serializable, non-sensitive inputs that identify the result in the
  query key, such as resource ID, tenant, filters, and pagination. Reuse key
  conventions so reads and invalidations target the same resources. Set
  freshness and retry behavior according to the endpoint and product needs.
- Forward the query function's `AbortSignal` to Axios for cancellable reads.
  Account for cancellation in error handling. Use the existing configured
  Axios instance, keep transport details at the request boundary, and give retry
  policy a single owner. Verify idempotency before retrying writes.
- Handle loading, background refresh, empty results, and failure according to
  the user's journey. Invalidate scoped keys or update the cache after a
  successful mutation. If optimistic updates are worthwhile, handle rollback
  and overlapping updates explicitly.

[Query keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys),
[Important defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults),
[Query cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation),
[Invalidations from mutations](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations),
[Axios cancellation](https://axios-http.com/docs/cancellation),
[Axios error handling](https://axios-http.com/docs/handling_errors)

## React Hook Form

- Supply deliberate `defaultValues` and use `register` for native inputs.
  Use `Controller` or `useController` for controlled components that need
  an adapter. Use scoped subscriptions such as `useWatch` or `useFormState`
  where they keep changes local.
- Use the project's validation conventions. Keep server validation
  authoritative and surface field errors and form-level failures accessibly.
  Preserve input on recoverable errors and prevent duplicate submissions where
  repeated writes would have side effects.

[useForm](https://react-hook-form.com/docs/useform),
[Controller](https://react-hook-form.com/docs/usecontroller/controller),
[useWatch](https://react-hook-form.com/docs/usewatch),
[useFormState](https://react-hook-form.com/docs/useformstate)
