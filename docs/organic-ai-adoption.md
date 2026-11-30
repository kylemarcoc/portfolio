# Organic AI Adoption

## Source commit

`4cd57f365f1e4c36c56d3b73ffb869b52bea4701`

## Adopted skills

- `.agents/skills/git-commit-push -> .agents/skills/git-commit-push`
- `.agents/skills/react-web-accessibility -> .agents/skills/react-web-accessibility`
- `.agents/skills/react-web-engineering -> .agents/skills/react-web-engineering`
- `.agents/skills/react-web-performance -> .agents/skills/react-web-performance`
- `.agents/skills/react-web-production-debugging -> .agents/skills/react-web-production-debugging`
- `.agents/skills/react-web-release-verification -> .agents/skills/react-web-release-verification`
- `.agents/skills/react-web-security -> .agents/skills/react-web-security`
- `.agents/skills/react-web-testing -> .agents/skills/react-web-testing`
- `.agents/skills/react-web-ui-from-image -> .agents/skills/react-web-ui-from-image`
- `.agents/skills/react-web-ui-review -> .agents/skills/react-web-ui-review`

## Adapted guidance and guardrails

- `AGENTS.md -> AGENTS.md`
- `RULES.md -> RULES.md`
- `.agents/memory/README.md -> .agents/memory/README.md`
- `docs/guardrails/README.md -> docs/guardrails/README.md`
- `docs/guardrails/foundations/accessibility.md -> docs/guardrails/foundations/accessibility.md`
- `docs/guardrails/foundations/architecture.md -> docs/guardrails/foundations/architecture.md`
- `docs/guardrails/foundations/error-handling.md -> docs/guardrails/foundations/error-handling.md`
- `docs/guardrails/foundations/performance.md -> docs/guardrails/foundations/performance.md`
- `docs/guardrails/foundations/release-and-deployment.md -> docs/guardrails/foundations/release-and-deployment.md`
- `docs/guardrails/foundations/routing-and-url-state.md -> docs/guardrails/foundations/routing-and-url-state.md`
- `docs/guardrails/foundations/security.md -> docs/guardrails/foundations/security.md`
- `docs/guardrails/foundations/testing.md -> docs/guardrails/foundations/testing.md`
- `docs/guardrails/foundations/ui-craft.md -> docs/guardrails/foundations/ui-craft.md`
- `docs/guardrails/framework-agnostic/tailwind-css.md -> docs/guardrails/framework-agnostic/tailwind-css.md`
- `docs/guardrails/framework-agnostic/typescript.md -> docs/guardrails/framework-agnostic/typescript.md`
- `docs/guardrails/framework-agnostic/zod.md -> docs/guardrails/framework-agnostic/zod.md`
- `docs/guardrails/react-libraries/lucide-react.md -> docs/guardrails/react-libraries/lucide-react.md`
- `docs/guardrails/react-libraries/react-hook-form.md -> docs/guardrails/react-libraries/react-hook-form.md`
- `docs/guardrails/react-libraries/react.md -> docs/guardrails/react-libraries/react.md`

## Intentional omissions and open items

- `.agents/skills/adopt-organic-ai`: omitted because the repository-adoption skill is not vendored into target projects unless explicitly requested.
- `docs/maintenance.md`: omitted because it is source-only maintenance guidance for the Organic AI repository.
- `docs/guardrails/framework-agnostic/axios.md`, `docs/guardrails/react-libraries/redux-toolkit.md`, `docs/guardrails/react-libraries/rtk-query.md`, `docs/guardrails/react-libraries/tanstack-query.md`, `docs/guardrails/react-libraries/zustand.md`: omitted because this monorepo does not use Axios, Redux Toolkit, RTK Query, TanStack Query, or Zustand.
- `README.md`: updated inbound guardrail links from `docs/react-app-guardrails/` to `docs/guardrails/`; pre-existing broken `./docs/*.md` links in `README.md` and `.github/PULL_REQUEST_TEMPLATE.md` left over from commit `7c1d8d2` remain untouched to preserve strict Organic AI adoption scope.
