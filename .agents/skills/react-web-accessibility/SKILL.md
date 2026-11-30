---
name: react-web-accessibility
description: Audit browser accessibility or implement complex keyboard, focus, announcement, or custom widget behavior in React apps.
---

# React Web Accessibility

## Scope the review

- Use the project's stated accessibility target and browser and assistive technology support. If no target is stated, use WCAG 2.2 Level AA as a review reference and disclose that assumption. Cite the applicable success criterion for standards findings. Use ARIA Authoring Practices for interaction guidance and verify behavior in supported environments. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | [APG guidance and support caveats](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/)
- Start from the affected route and user task. Exercise states that can change the outcome, such as an open popup, an invalid submission, an asynchronous result, or a narrow viewport. For a shared component, check representative consumers when their composition changes its behavior.

## Check affected behavior

Verify behavior against [React accessibility guardrails](../../../docs/guardrails/foundations/accessibility.md#guardrails)
(and [React Hook Form guardrails](../../../docs/guardrails/react-libraries/react-hook-form.md)
for field error wiring):

- **Rendered roles, names, and widget contracts:** inspect rendered semantics
  and verify custom widgets end-to-end against [APG patterns](https://www.w3.org/WAI/ARIA/apg/patterns/).
  [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- **Keyboard, forms, and live announcements:** complete tasks keyboard-only
  (including error trigger, correction, and resubmission), and confirm dynamic
  announcements with a supported screen reader when available.
  [WCAG operability criteria](https://www.w3.org/TR/WCAG22/#operable) |
  [WAI form notifications](https://www.w3.org/WAI/tutorials/forms/notifications/) |
  [WCAG status messages](https://www.w3.org/TR/WCAG22/Understanding/status-messages.html)
- **Resize, reflow, and pointer input:** test text resize and narrow viewport
  reflow where applicable, and check pointer dragging criteria and exceptions
  for changed interactions.
  [WAI Easy Checks](https://www.w3.org/WAI/test-evaluate/preliminary/)

## Verify and report

- Combine rendered inspection, keyboard checks, and targeted assistive technology checks with existing automation. If Playwright and axe are available, reach the intended state and wait for it before scanning. Review flagged elements and items needing manual review. Use focused interaction assertions for regressions such as keyboard activation and focus restoration. [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing)
- Report the route and state, reproduction steps, user impact, evidence, and relevant criterion or design guidance for each finding. Repeat the same check after a fix. Record the browsers, assistive technologies, and states exercised, plus any gaps. Limit conclusions to the evidence. WCAG conformance requires evaluation of full pages and complete processes within the claim. [WCAG conformance requirements](https://www.w3.org/TR/WCAG22/#conformance-reqs)
