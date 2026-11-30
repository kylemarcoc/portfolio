---
name: react-web-security
description: Perform targeted security reviews or verify changes to how React apps enforce trust boundaries around untrusted content, identity, data, or third-party code.
---

# React Web Security

Start with the affected route or change. Trace relevant inputs from the URL, user content, browser storage, or API response to where the app renders, stores, transmits, or acts on them. Inspect the server handlers and deployment configuration when they control the boundary under review.

Audit each boundary against [React security guardrails](../../../docs/guardrails/foundations/security.md#guardrails):

- **Untrusted sinks, navigation, and third-party code:** trace user/API input to
  render sinks, DOM APIs, links/redirects, embeds, and dependency advisories
  (verifying installed versions, reachable code paths, and deployment context).
- **Auth, sessions, and browser exposure:** trace login, refresh, CSRF, and
  logout cache cleanup across server handlers and client stores; inspect
  built artifacts, env config, storage, URLs, error reports, and telemetry for
  unintended exposure.

For each finding, cite the affected code, explain the data or permission at risk, and describe the smallest fix that preserves intended behavior. State which controls you could verify when server or deployment evidence is missing. When implementing a fix, verify both the permitted behavior and the expected rejection or safe rendering with focused assertions and synthetic data.
