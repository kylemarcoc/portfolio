---
name: react-web-testing
description: Design and run React test coverage for critical browser workflows, hard-to-reproduce regressions, or capacity and concurrency risks.
---

# React Web Testing

Read the behavior contract, feature entry point, nearby tests, runner config,
and CI checks. Use the app's package manager, runners, and fixtures. Apply
[React testing guardrails](../../../docs/guardrails/foundations/testing.md) for
layer selection, accessible locators, `userEvent`, MSW boundary mocks, retrying
assertions, per-test isolation, and trace diagnostics.

## Browser end-to-end

Start with the affected Playwright spec and the project's configured browser
targets, and report any failures that pass on retry.
[Best practices for Playwright projects](https://playwright.dev/docs/best-practices)

## Stress tests

- Use the existing load runner or a focused workload harness at the affected
  layer in an isolated test environment. Define representative inputs, data
  size, rate or concurrency, duration, and stop limits before running.
- Start with a baseline, increase to the target load, and check recovery after
  the load subsides. Verify the relevant correctness invariants, such as no
  lost or duplicate writes. Record applicable metrics such as p95 latency,
  throughput, error rate, and resource use. Compare against the project's
  targets or report the observed values and where degradation began.
  [API load testing](https://grafana.com/docs/k6/latest/testing-guides/api-load-testing/)
- Keep expensive workloads in a separate on-demand or scheduled check when
  they would make routine feedback slow. For measuring loading or rendering
  costs in the browser, use [React Web Performance](../react-web-performance/SKILL.md).

Follow [Verify behavior](../../../RULES.md#verify-behavior) for focused-first check
escalation, reproduction-before-fix, and result reporting (scenarios, commands,
and missing runners, browsers, services, or data; a manual check can provide
evidence when automation is unavailable).
