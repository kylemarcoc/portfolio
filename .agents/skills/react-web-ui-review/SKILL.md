---
name: react-web-ui-review
description: Review rendered React interfaces for visual QA, reference matching, or layout defects that span viewports.
---

# React UI Review

Open the affected route through the app's normal entry point with representative
data. Use the project's browser tooling. When a design reference is supplied,
match its viewport, theme, and UI state before judging differences. Otherwise use
nearby screens and the project's components, tokens, and breakpoints as the
baseline.

Check narrow and wide layouts. For breakpoint bugs, inspect both sides of the
affected breakpoint, including a width between the supplied designs when useful.
Look for horizontal overflow, clipping, overlapping controls, and text wrapping
that hides content or shifts actions. Use long realistic content and exercise
loading, empty, and error states where they affect the layout.

Verify visual craft and restraint against that baseline and the
[UI Craft guardrails](../../../docs/guardrails/foundations/ui-craft.md#guardrails),
flagging visual regressions or decorative clutter that does not serve clarity or
feedback.

For visual fixes, capture before-and-after screenshots when browser tooling
allows. Keep viewport, theme, data, and state comparable, and verify the change
in the rendered route. If a screenshot differs, check computed styles and layout
bounds to confirm the cause before editing. Use the project's existing
screenshot tests when available.

Report findings with the route, viewport, UI state, and user-visible effect.
Include captures when they help verify the result. If the app could only be
reviewed from source, identify the browser checks that remain unverified.
