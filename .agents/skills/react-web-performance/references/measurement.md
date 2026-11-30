# Web Vitals and profiling

## Choose a signal and a tool

| Symptom                                  | Signal and investigation                                                                                                                                                                                                                |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Main content appears late                | Inspect Largest Contentful Paint (LCP) and the LCP element. Use Chrome DevTools Network and Performance to check response time, resource discovery and priority, and render delay.                                                      |
| Interaction feels sluggish               | Inspect Interaction to Next Paint (INP) in field data. Reproduce the interaction in the Performance panel and inspect input delay, handler work, and presentation delay. Use the React DevTools Profiler if the trace implicates React. |
| Content moves unexpectedly               | Inspect Cumulative Layout Shift (CLS) and layout shift clusters. Check whether media, fonts, or late content move visible elements.                                                                                                     |
| A React update seems expensive           | Record the same interaction in React DevTools Profiler. Compare commits and render durations. Use `<Profiler>` with `onRender` when programmatic timings are needed. Correlate the result with browser work.                            |
| Requests repeat or render in a waterfall | Use Chrome DevTools Network for timing and initiators. Use TanStack Query Devtools, where available, to inspect cache and observer behavior.                                                                                            |

Evaluate 75th-percentile Core Web Vitals against the thresholds in
[React performance guardrails](../../../../docs/guardrails/foundations/performance.md#guardrails).
Segment by mobile and desktop where the data permits, and check route and sample
coverage before using origin-level Chrome UX Report data to support a
route-specific claim.
[Web Vitals](https://web.dev/articles/vitals),
[Chrome UX Report](https://developer.chrome.com/docs/crux)

## Capture and compare

- Use the project's real-user monitoring where available. The `web-vitals`
  library can collect field metrics through an existing approved telemetry
  path when instrumentation is in scope. Use lab traces to explain observed
  symptoms. Lighthouse can surface lab diagnostics. Its Total Blocking Time
  is a lab proxy for responsiveness and does not measure field INP.
- Define the app revision, route, account state, input data, interaction,
  build mode, browser, device or throttling settings, and cache state.
  Use a production build for representative browser timings. For React's
  production profiling APIs, use a profiling-enabled build and account for
  its overhead. Keep build and tooling conditions consistent within a
  comparison.
- Reproduce before changing code. Use comparable runs and report the range
  or typical value when results are noisy. Compare the changed journey against
  the baseline, including any shifted cost. For example, verify that a loading
  optimization preserves the first interaction and that virtualization
  preserves keyboard navigation.
- Report the route, interaction, tool, build and test conditions, samples,
  before and after values, and any remaining uncertainty. Cite a trace,
  profile, or query when available and suitable to share. Label field and lab
  results explicitly. When field data is pending, report the lab findings
  as lab results and describe the outstanding field validation.

[Lab and field data](https://web.dev/articles/lab-and-field-data-differences),
[`web-vitals` library](https://github.com/GoogleChrome/web-vitals),
[Chrome DevTools Performance](https://developer.chrome.com/docs/devtools/performance/overview),
[Chrome DevTools Network](https://developer.chrome.com/docs/devtools/network),
[Lighthouse](https://developer.chrome.com/docs/lighthouse/overview),
[React DevTools](https://react.dev/learn/react-developer-tools),
[React Profiler](https://react.dev/reference/react/Profiler),
[TanStack Query Devtools](https://tanstack.com/query/latest/docs/framework/react/devtools)
