---
name: react-web-production-debugging
description: Diagnose React app failures in deployed environments. Use when a route or workflow fails in production or staging or when a regression appears after a release.
---

# React Production Debugging

## Establish the failing environment

- Capture the affected route and user action, environment, timestamp with timezone, and known scope. Identify the deployed release from build metadata, the deployment dashboard, or CI records. Use a last-known-good release for comparison when available.
- Locate the app's runbook, CI deployment configuration, hosting logs, and browser error reporting. Use the sources configured for that app. If access is missing, use available sanitized evidence and identify which correlation remains unverified.
- Start with read-only evidence and safe reproduction. Use test accounts or staging when a workflow writes data. Get authorization before changing live deployments, caches, flags, or data. Redact credentials and personal data from shared logs and browser captures.

## Trace the first failure

Follow the failing browser action through the console and network panel. Correlate browser events with logs using the release, timestamp, route, and request ID where available. Match source maps to the deployed artifact before relying on original stack frames.

Use the observed symptom to choose the next check.

- **Blank page or failed lazy route.** Check whether the loaded HTML references assets that the host still serves. Compare the failing session with a fresh session before clearing its cache so stale HTML or service worker state remains observable.
- **Hydration or first-render error.** Compare the server response with the first client render for the same request context. Check release alignment, build-time settings, and render inputs where the mismatch occurs.
- **Failed API action.** Inspect the first failing response and trace it through the application and upstream logs. Compare request origin, session state, and the API contract before changing the React caller.
- **Direct navigation fails.** Compare an in-app transition with a direct request to the same route. Inspect hosting rewrites, base paths, and server route handling at the boundary where responses diverge.

## Verify and report

- Reproduce the original workflow with the production build or in staging. Match the relevant deployment conditions, such as a previously cached page, direct navigation, or an authenticated session. Use [React Web Testing](../react-web-testing/SKILL.md) when choosing regression coverage and [React Web Performance](../react-web-performance/SKILL.md) when the symptom is a slowdown.
- Run the same reproduction after the fix and check the nearest affected workflow. If production verification is authorized, confirm the intended release is serving traffic and check the original symptom or error signal there.
- Report the affected release and workflow, the evidence supporting the cause, the fix or mitigation, and where it was verified. Mark any remaining hypotheses and missing evidence explicitly.

For baseline preventive rules and minimal safe patterns during routine React work, see [React error-handling guardrails](../../../docs/guardrails/foundations/error-handling.md) and [React release and deployment guardrails](../../../docs/guardrails/foundations/release-and-deployment.md).
