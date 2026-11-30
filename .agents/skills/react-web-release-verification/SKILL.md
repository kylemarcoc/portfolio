---
name: react-web-release-verification
description: Prepare and verify React app releases in staging or production. Use for release readiness, post-deployment smoke checks, or validating CI, hosting, routing, or environment configuration changes on the deployed app.
---

# React Release Verification

## Identify the release

- Check the app's release runbook, CI workflow, and hosting configuration. Identify the target environment and URL, expected commit or build, critical browser journey, and any checks specific to the change.
- Correlate the successful CI run and its artifact with the deployment record. Confirm the live revision using served build metadata or hosting traffic assignment when available. A reachable URL and a completed CI job alone leave the serving revision unverified.

## Check the deployed app

- Use the target URL and the app's existing smoke suite or a browser. Start with a fresh browser session. Exercise the critical journey and open a representative nested route directly, including a reload. Check that the route renders and its required assets and API requests succeed. If the release changes caching or a service worker, also check a session that loaded the previous build.
- Match checks to the change. For example, validate an affected sign-in redirect on the deployed origin or check that a changed public build-time setting reaches the browser. Use staging or authorized test data for journeys that write state.
- If a check fails, capture the route or action, expected and observed behavior, environment, release, and timestamp with timezone. Use [React Production Debugging](../react-web-production-debugging/SKILL.md) when diagnosis is in scope.

## Report readiness

- Report the expected and observed release, the checks that passed or failed, and any gaps in access or evidence. Before deployment, mark live checks as pending and identify what to verify once the release serves traffic.
- Identify the last-known-good release from deployment history and note known rollback constraints, such as incompatible migrations, when relevant. Follow the app's runbook and the user's authorization for deployment or rollback.

For baseline caching, rewrite, env, source-map, and routing defaults during routine React work, see [React release and deployment guardrails](../../../docs/guardrails/foundations/release-and-deployment.md) and [React routing and URL state guardrails](../../../docs/guardrails/foundations/routing-and-url-state.md).
