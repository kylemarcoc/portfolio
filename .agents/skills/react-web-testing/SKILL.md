---
name: react-web-testing
description: Design and run React test coverage for critical browser workflows, hard-to-reproduce regressions, or capacity and concurrency risks.
---

# React Web Testing

Read the behavior contract, feature entry point, nearby tests, runner config,
and CI checks. Use the app's package manager, runners, and fixtures. For each
changed behavior, pick the narrowest test that can observe the failure. Reuse
existing coverage when it already proves the outcome.

| Scenario           | Check to use                                                                                                                                                                                                                           |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Happy path         | Verify a representative valid input or user journey reaches the expected result, including persistence when it is part of the contract.                                                                                                |
| Edge cases         | Use unit tests for input boundaries and transitions. Use integration or UI tests for relevant failures and recovery, such as an empty result, invalid input, a failed request, or a repeated submit.                                   |
| Regression         | Reproduce the reported symptom at the narrowest reliable layer. Confirm the check fails for the expected reason before the fix when feasible and passes after it.                                                                      |
| UI                 | Exercise changes through rendered controls and assert visible states. Check keyboard use, focus, and responsive layout when affected. Use screenshots when visual appearance is the requirement and the capture environment is stable. |
| Browser end-to-end | Drive a critical journey from its normal entry point through the app boundaries it must prove. Assert the user-visible result and, when relevant, that it survives reload or a return visit.                                           |
| Stress             | Exercise peak or above-normal workload when capacity matters. Test races or retry behavior with a focused integration check when controlled concurrency can reproduce the risk.                                                        |

## Browser end-to-end

- Use role and accessible name or label locators where possible. Use the
  runner's retrying assertions to wait for observable state changes.
- Give each test its own browser state and isolate mutable test data across
  workers. Seed and clean up data using existing fixtures. Keep the app
  integration under test real in the test environment and control external
  dependencies at their boundary.
- Start with the affected spec and the project's configured browser targets.
  Use a trace to diagnose intermittent failures and report failures that pass
  on retry. [Best practices for Playwright projects](https://playwright.dev/docs/best-practices)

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

Run the focused case first, then the relevant wider checks. Report the
scenarios and commands run, results, and any missing runner, browser, service,
or data. A manual check can provide evidence when automation is unavailable.
