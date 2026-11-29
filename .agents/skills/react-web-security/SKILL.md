---
name: react-web-security
description: Perform targeted security reviews or verify changes to how React apps enforce trust boundaries around untrusted content, identity, data, or third-party code.
---

# React Web Security

Start with the affected route or change. Trace relevant inputs from the URL, user content, browser storage, or API response to where the app renders, stores, transmits, or acts on them. Inspect the server handlers and deployment configuration when they control the boundary under review.

- **Rendered content and navigation.** Prefer React text rendering for user content. Review raw HTML, Markdown rendering, DOM writes, links, and redirects separately. Where rich HTML is required, verify that the sanitizer covers the final rendering path. For navigation, parse the destination and check the allowed protocols and origins for the feature.
- **Authentication and authorization.** Trace session handling through login, refresh, and logout when relevant. Check that server handlers enforce identity, role, tenant, and resource ownership for each protected operation. Verify that cookie-authenticated mutations have appropriate CSRF protection. Review whether client caches can retain data across account changes.
- **Browser data exposure.** Check what reaches shipped JavaScript, browser storage, URLs, error reports, and third-party telemetry. Follow the framework's environment variable rules and inspect built artifacts when exposure is unclear. Keep privileged credentials server-side and limit the sensitive data sent to the browser.
- **Third-party code.** Review what scripts and embeds can access on the page. Check dependency findings against the installed version, affected code path, and deployment context before recommending an upgrade.

For each finding, cite the affected code, explain the data or permission at risk, and describe the smallest fix that preserves intended behavior. State which controls you could verify when server or deployment evidence is missing. When implementing a fix, verify both the permitted behavior and the expected rejection or safe rendering with focused assertions and synthetic data.
