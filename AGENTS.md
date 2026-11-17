# Repository Guidelines

## Project Structure

This npm-workspaces monorepo uses Turborepo. User-facing apps live in `apps/portfolio`, `apps/storefront`, and `apps/sanitiser`; `apps/storybook` catalogs the shared components in `packages/ui`. Shared TypeScript settings are in `packages/tsconfig`. App code, tests, and translations belong to their owning workspace. Apps must not import another app's source; use the public `@portfolio/ui` entry points for shared UI.

## Development and Checks

Run commands from the repository root. Install from the committed lockfile with `npm ci`. Use `npm run dev` to start all apps and Storybook, or `npm run dev:portfolio`, `npm run dev:storefront`, `npm run dev:sanitiser`, and `npm run dev:storybook` for one workspace. Common checks are:

- `npm run lint` — lint the repository with Oxlint.
- `npm run format:check` — check formatting across the repository with Prettier.
- `npm run test` — run workspace tests with Turbo.
- `npm run typecheck` — type-check workspaces.
- `npm run build` — build apps and Storybook.
- `npx --no-install prettier --check <files>` — check formatting on changed files.

## Required Reading

Read [Validation](docs/validation.md) for every change. Read [Architecture](docs/architecture.md) for application code, shared packages, workspace dependencies, or tooling; [Behavior](docs/behavior.md) when changing app or shared UI behavior; and [Deployment](docs/deployment.md) for routes, navigation, base paths, builds, or hosting. Read [Shared UI](packages/ui/README.md) when changing its integration. For documentation-only changes, read Validation and any guide whose claims change. Check documentation against source; do not change runtime behavior to match inaccurate docs.

## Style and Tests

Use TypeScript and follow nearby code patterns (note that `apps/sanitiser` keeps its PDF engine in JavaScript `.mjs` modules). Prettier uses two-space indentation, single quotes in JavaScript/TypeScript, semicolons, and trailing commas. React component folders and component files use PascalCase in Vite apps and `@portfolio/ui`, while `apps/sanitiser` follows Next.js kebab-case feature naming (see [Architecture](docs/architecture.md)). Tests use `*.test.ts` or `*.test.tsx` and are colocated with their code. Tests use Vitest and, for UI, React Testing Library. Add or update stories beside shared UI components when their variants or behavior change.

## Commits and Pull Requests

Recent commits use short lowercase subjects; some use scoped Conventional Commit forms such as `fix(sanitiser): ...`, while others use plain phrases. Keep subjects concise and use a scope when helpful. Pull requests should describe the change and user impact, note relevant checks run, link an issue when applicable, and include screenshots for visible UI changes.

## Contributor Notes

Keep the single root `package-lock.json` and add dependencies to the owning workspace. Preserve English and Filipino translations in `apps/portfolio` and `apps/storefront` (`apps/sanitiser` is English-only), accessibility, and each app's deployment base. Update the relevant documentation when public behavior, exports, commands, or release steps change.
