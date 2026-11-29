# Organic AI Adoption

## Source commit

`0924a07aabb04c2f7caa7228ef1f1ec9b8238fb5`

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
- `docs/react-app-guardrails/README.md -> docs/react-app-guardrails/README.md`
- `docs/react-app-guardrails/architecture.md -> docs/react-app-guardrails/architecture.md`
- `docs/react-app-guardrails/react.md -> docs/react-app-guardrails/react.md`
- `docs/react-app-guardrails/react-hook-form.md -> docs/react-app-guardrails/react-hook-form.md`
- `docs/react-app-guardrails/tailwind-css.md -> docs/react-app-guardrails/tailwind-css.md`
- `docs/react-app-guardrails/typescript.md -> docs/react-app-guardrails/typescript.md`
- `docs/react-app-guardrails/zod.md -> docs/react-app-guardrails/zod.md`

## Intentional omissions and open items

- `.agents/skills/adopt-organic-ai`: omitted because the repository-adoption skill is not vendored into target projects unless explicitly requested.
- `docs/react-app-guardrails/axios.md`, `docs/react-app-guardrails/redux-toolkit.md`, `docs/react-app-guardrails/rtk-query.md`, `docs/react-app-guardrails/tanstack-query.md`, `docs/react-app-guardrails/zustand.md`: omitted because this monorepo does not use Axios, Redux Toolkit, RTK Query, TanStack Query, or Zustand.
- `README.md` and `.github/PULL_REQUEST_TEMPLATE.md`: pre-existing broken `./docs/*.md` links left over from commit `7c1d8d2` were intentionally left untouched to preserve strict Organic AI adoption scope.
