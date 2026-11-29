---
name: react-web-accessibility
description: Audit browser accessibility or implement complex keyboard, focus, announcement, or custom widget behavior in React apps.
---

# React Web Accessibility

## Scope the review

- Use the project's stated accessibility target and browser and assistive technology support. If no target is stated, use WCAG 2.2 Level AA as a review reference and disclose that assumption. Cite the applicable success criterion for standards findings. Use ARIA Authoring Practices for interaction guidance and verify behavior in supported environments. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | [APG guidance and support caveats](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/)
- Start from the affected route and user task. Exercise states that can change the outcome, such as an open popup, an invalid submission, an asynchronous result, or a narrow viewport. For a shared component, check representative consumers when their composition changes its behavior.

## Check affected behavior

- **Semantics and names.** Prefer native elements with the required behavior, such as links for navigation and buttons for actions. Inspect rendered roles, names, and states. Associate visible labels with form controls and include visible control text in the accessible name. For a custom widget, follow the matching pattern's keyboard behavior alongside its roles and states. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | [APG patterns](https://www.w3.org/WAI/ARIA/apg/patterns/)
- **Keyboard and focus.** Complete the task with the keyboard. Check logical order, visible focus, and focus obscured by sticky content. Test the keys defined by the widget pattern. For a modal, check meaningful initial focus inside it, forward and reverse Tab wrapping, Escape, a visible close control, and an inert background. On close, return focus to the trigger by default or a logical destination if the trigger is gone or the workflow calls for it. [WCAG operability criteria](https://www.w3.org/TR/WCAG22/#operable) | [APG modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
- **Forms and dynamic updates.** Trigger errors, then correct and resubmit. Make errors visible, associate field-specific messages with their controls, and check that the invalid state is conveyed. For status updates such as save results, use semantics that allow announcements without moving focus. Verify the actual update with a supported screen reader when available. [WAI form notifications](https://www.w3.org/WAI/tutorials/forms/notifications/) | [WCAG status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)
- **Content and presentation.** Where affected, check headings, meaningful image alternatives, contrast, and cues that convey meaning without color alone. Test text resize and narrow reflow where applicable. For changed pointer interactions, check the applicable target-size and dragging criteria and their exceptions. [WAI Easy Checks](https://www.w3.org/WAI/test-evaluate/preliminary/) | [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Verify and report

- Combine rendered inspection, keyboard checks, and targeted assistive technology checks with existing automation. If Playwright and axe are available, reach the intended state and wait for it before scanning. Review flagged elements and items needing manual review. Use focused interaction assertions for regressions such as keyboard activation and focus restoration. [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing)
- Report the route and state, reproduction steps, user impact, evidence, and relevant criterion or design guidance for each finding. Repeat the same check after a fix. Record the browsers, assistive technologies, and states exercised, plus any gaps. Limit conclusions to the evidence. WCAG conformance requires evaluation of full pages and complete processes within the claim. [WCAG conformance requirements](https://www.w3.org/TR/WCAG22/#conformance-reqs)
