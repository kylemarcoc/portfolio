# Dependency versions

Resolve the latest stable release of each library the project uses at the time
of scaffolding or an authorized upgrade. A floating version in the manifest
does not provide reproducible installs. Use the workspace's normal version
ranges and commit the lockfile through the project's usual workflow.

1. Identify the package manager, configured registry, runtime and supported
   browsers. Check the framework's React compatibility, renderer, and styling
   integration. Read the manifest and lockfile for the affected workspace.
2. Query the configured registry for the candidate version and its requirements.
   The registry's `latest` tag is a starting point. Confirm the candidate is
   stable in the maintainer's release notes since publishers control dist-tags.
   Check `peerDependencies`, `engines`, and version-specific migration notes.
3. Select the newest compatible stable releases. Keep `react` and `react-dom`
   aligned, and check React type packages if the project uses TypeScript.
   Explain any compatibility constraint that requires an older version.
4. Use the repository's package manager to update the targeted manifest and
   lockfile. Inspect the diff for unintended upgrades. Run a clean lockfile
   install where practical, then the relevant checks and affected flows.

An example read-only lookup for npm projects is
`npm view @tanstack/react-query@latest version peerDependencies engines --json`.
Use the project's equivalent registry command for another package manager.
If registry information is unavailable, report the version you verified and
identify any claim about the current release that still needs confirmation.
[npm view](https://docs.npmjs.com/cli/v11/commands/npm-view/),
[npm dist-tags](https://docs.npmjs.com/cli/v11/commands/npm-dist-tag/)

## Migrate core dependencies

Use this workflow when an upgrade changes APIs, configuration, runtime
requirements, or behavior that the app relies on.

1. Start from the lockfile's resolved versions. For each affected app or
   package, check compatibility across the target dependency, its peers,
   and the build and deployment runtimes. Include plugins and adapters that
   share those requirements.
2. Read the maintainers' migration guides for the versions crossed. Locate
   affected APIs and configuration before editing. If two changes must land
   together to keep peer requirements valid, update them in the same step.
   If you use a codemod, review its diff and check for missed usages.
3. Establish a baseline for the affected checks and critical user journeys
   when feasible. After the upgrade, repeat them using the updated lockfile
   and exercise the production build where build or runtime behavior changed.
   Report failed or skipped checks and any remaining compatibility work.

| Project                                | Registry package                                            | Maintainer guidance                                                                                                                               |
| -------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| React and Hooks                        | `react`, `react-dom`                                        | [React versions](https://react.dev/versions), [Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks)                                  |
| TypeScript                             | `typescript`                                                | [Releases](https://github.com/microsoft/TypeScript/releases), [Documentation](https://www.typescriptlang.org/docs/)                               |
| Tailwind CSS                           | `tailwindcss`, plus any build integration the project needs | [Framework guides](https://tailwindcss.com/docs/installation/framework-guides), [Upgrade guide](https://tailwindcss.com/docs/upgrade-guide)       |
| Lucide React                           | `lucide-react`                                              | [Releases](https://github.com/lucide-icons/lucide/releases), [React guide](https://lucide.dev/guide/packages/lucide-react)                        |
| Zustand                                | `zustand`                                                   | [Releases](https://github.com/pmndrs/zustand/releases), [Documentation](https://zustand.docs.pmnd.rs/)                                            |
| TanStack Query                         | `@tanstack/react-query`                                     | [Releases](https://github.com/TanStack/query/releases), [React installation](https://tanstack.com/query/latest/docs/framework/react/installation) |
| React Hook Form                        | `react-hook-form`                                           | [Releases](https://github.com/react-hook-form/react-hook-form/releases), [Documentation](https://react-hook-form.com/get-started)                 |
| Zod                                    | `zod`                                                       | [Releases](https://github.com/colinhacks/zod/releases), [Documentation](https://zod.dev/)                                                         |
| Axios                                  | `axios`                                                     | [Releases](https://github.com/axios/axios/releases), [Documentation](https://axios-http.com/)                                                     |
| Redux Toolkit & RTK Query _(optional)_ | `@reduxjs/toolkit`, `react-redux`                           | [Releases](https://github.com/reduxjs/redux-toolkit/releases), [Documentation](https://redux-toolkit.js.org/)                                     |

Hooks come with React. If TypeScript, linting, DevTools, or a Tailwind
integration is needed, check its compatibility as part of the relevant task.
