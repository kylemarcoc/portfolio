# State, requests, and forms

Assign each value one clear owner per
[State and data ownership](../../../../docs/guardrails/README.md#state-and-data-ownership).
For example, an edit form can initialize from a query result, hold its own
draft, then commit via a mutation—handling refetched defaults vs. dirty edits per
[React Hook Form guardrails](../../../../docs/guardrails/react-libraries/react-hook-form.md#do).

## Integrate an API-backed screen

1. Check the endpoint contract against the schema, generated client, or server
   handler. Confirm request shapes, successful responses, and errors the UI can
   act on. Reuse the app's request client and error mapping.
2. Identify which screens read the data before wiring a mutation, then update
   or invalidate affected queries via established query keys or cache tags
   when using TanStack Query or RTK Query.
3. Verify initial loading, empty results, and recovery from a failed read.
   Where the app keeps data visible during a background refresh, check that a
   failed refresh preserves that data and surfaces the failure as intended.
   For writes, verify that a rejected save preserves the draft and that a
   successful save updates the affected views.

For a profile editor, check that saving a display name updates both the
settings screen and the header. Check that a rejected save leaves the edited
name in the form and shows the server error in the appropriate place.

## Zustand

When Zustand (or Redux Toolkit) is introduced, use granular selectors,
`useShallow`, immutable updates, and per-request SSR store isolation.
[Zustand selectors and useShallow](https://zustand.docs.pmnd.rs/learn/guides/prevent-rerenders-with-use-shallow)

## TanStack Query and Axios

When TanStack Query (or RTK Query with Redux) and Axios are used, follow
established patterns for query key factories, `AbortSignal` cancellation,
single-owner retries, background-refresh errors, and cache invalidation or
optimistic rollback.

[Query keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys),
[Important defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults),
[Query cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation),
[Invalidations from mutations](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations),
[Axios cancellation](https://axios-http.com/docs/cancellation),
[Axios error handling](https://axios-http.com/docs/handling_errors)

## React Hook Form

Follow [React Hook Form guardrails](../../../../docs/guardrails/react-libraries/react-hook-form.md)
for `defaultValues`, `register` vs. `Controller`, scoped `useWatch` / `useFormState`
subscriptions, server error mapping, and duplicate-submit protection.

[useForm](https://react-hook-form.com/docs/useform),
[Controller](https://react-hook-form.com/docs/usecontroller/controller),
[useWatch](https://react-hook-form.com/docs/usewatch),
[useFormState](https://react-hook-form.com/docs/useformstate)
