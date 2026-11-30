---
name: react-web-performance
description: Measure and diagnose React browser performance or verify changes that pose a credible risk to a critical loading or interaction path.
---

# React Web Performance

Define the affected route, user action, and symptom. Follow the measurement
workflow in [Web Vitals and profiling](references/measurement.md).

1. Capture a baseline in the appropriate environment. Use field data for
   user impact when available and a reproducible lab scenario to isolate the
   bottleneck. Record the conditions needed to repeat the capture.
2. Choose the tool that can explain the observed cost. Inspect the browser
   trace or network waterfall for browser work and requests. Use React
   DevTools Profiler or `<Profiler>` when React rendering is implicated.
3. Make the smallest change that addresses the measured bottleneck. Check
   whether you can remove repeated work, requests, or state updates before
   adding a cache or another optimization layer. Exercise the affected flow and
   preserve correctness, accessibility, and perceived responsiveness.
4. Compare repeated captures under consistent conditions. Report the metric,
   before and after values, conditions, and evidence limits. When no baseline
   or applicable tool is available, report the available evidence and keep
   expected effects qualified. Let the performance goal and the measured
   benefit justify any further complexity.

For baseline preventive rules and minimal safe patterns during routine React work, see [React performance guardrails](../../../docs/guardrails/foundations/performance.md).
