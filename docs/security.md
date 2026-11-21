# Security

Use least privilege and deny access by default. Treat browser input, external
API data, files, URLs, and events as untrusted. Verify each protected operation
where the data is read or changed, and layer private storage, safe rendering,
and deployment controls around that check. Keep security policy with the owning
app and keep privileged code behind the server boundary.
[OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)

| Concern            | Frontend responsibility                                      | Server or hosting responsibility                                     |
| ------------------ | ------------------------------------------------------------ | -------------------------------------------------------------------- |
| Session and access | Show the current session state, guide navigation, clear data | Verify credentials and expiry, enforce resource ownership            |
| Data and files     | Render safe text, validate for usability, minimize retention | Validate inputs and files, scope reads and writes, limit exposure    |
| Requests           | Send credentials only to their intended endpoint             | Enforce permissions, set CORS and CSRF policy, limit costly requests |
| Secrets and errors | Use public configuration and safe UI messages                | Hold credentials, redact diagnostics, return safe error contracts    |
| Browser policies   | Use approved destinations, sources, and embed permissions    | Serve HTTPS and applicable security and cache headers                |

Static Vite apps and Storybook deliver public client bundles; any secret-bearing
integration or private data workflow belongs in a server-backed Next.js app
behind `import 'server-only';`. Document app-specific threat models, session
lifetimes, storage policies, and known security follow-ups in each owning
`apps/<app>/README.md`.
[Architecture](architecture.md#application-layers-and-dependency-rules),
[Feature structure](feature-structure.md#boundaries-and-public-apis)

## Authentication and authorization

- Verify caller identity, session expiry, and resource ownership on the server
  at every protected Server Action and HTTP Route Handler before reading or
  mutating private data. Route guards, client validation, and hidden UI controls
  guide UX only — treat client role claims and session or resource identifiers
  as untrusted inputs.
- For **anonymous capability sessions** (where an app has no account login),
  hold opaque session bearer tokens in browser memory only, store only the
  token hash on the server, compare in constant time, enforce bounded idle
  expiry, and support explicit revocation/cleanup.
- For **same-origin account login**, prefer a server-issued `Secure`,
  `HttpOnly` cookie with a narrow scope and an appropriate `SameSite` policy.
  Rotate the session on sign-in or privilege change, bound idle and absolute
  lifetimes, and revoke it on logout. Apply server-side CSRF protection to
  cookie-authenticated writes and keep safe HTTP methods read-only. Next.js
  Server Action origin checks complement application authorization.
  [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html),
  [OWASP CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html),
  [Next.js Data Security](https://nextjs.org/docs/app/guides/data-security)
- On an application `401`, stop protected work and prompt for a new session or
  sign-in. Handle `403` as access denied without retrying under the same
  permissions. Preserve deliberate `404` responses for unknown or undisclosed
  resources, and keep auth failures free of private resource details.
  [API design](api-design.md#runtime-validation-and-errors)

## XSS prevention and input validation

Render external strings as JSX text. Keep untrusted data out of raw HTML sinks,
inline script, and JavaScript evaluation. If a feature genuinely needs rich
HTML, use a maintained sanitizer with a narrow allowlist before rendering. Keep
the sanitizer updated and avoid modifying sanitized markup afterward. Input
shape validation and safe output handling address different risks. Validate
each URL's scheme and, when its purpose has known destinations, its exact
origin.
[React DOM](https://react.dev/reference/react-dom/components/common#dangerously-setting-the-inner-html),
[OWASP XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Scripting_Prevention_Cheat_Sheet.html)

For external links with known destinations, parse the input and use a trusted
configuration for the allowed origins. Render the label as text even when the
destination is rejected:

```tsx
type ResourceLinkProps = {
  destination: unknown;
  label: string;
  allowedOrigins: ReadonlySet<string>;
};

export function ResourceLink({ destination, label, allowedOrigins }: ResourceLinkProps) {
  if (typeof destination !== 'string') return <span>{label}</span>;

  let url: URL;
  try {
    url = new URL(destination);
  } catch {
    return <span>{label}</span>;
  }

  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    !allowedOrigins.has(url.origin)
  ) {
    return <span>{label}</span>;
  }

  return (
    <a href={url.href} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  );
}
```

Use controlled destinations for internal redirects and configured recipients
with encoded fields for `mailto:`. Validate responses from `unknown` before
using them for navigation, authenticated requests, realtime handlers, or
private file transfers. Use runtime schemas (such as Zod) for structured
boundaries and focused guards for small contracts. Validate again on the server
and enforce file type/header, size, ownership, and workflow state
independently (noting that file headers alone do not prove file safety).
[Coding standards](coding-standards.md#typescript),
[API design](api-design.md#runtime-validation-and-errors),
[OWASP File Upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)

## API communication, private storage, and browser storage

- Require HTTPS in production. Send bearer credentials only to their intended
  same-origin or allowlisted API endpoint. Construct routes locally or validate
  the origin and expected path before attaching credentials. Reject unexpected
  redirects on credentialed calls. Keep tokens out of navigable URLs, router
  state, and query keys.
- Treat short-lived signed storage URLs as bearer capabilities. Validate the
  exact approved HTTPS storage origin and expected path before uploading or
  downloading, and send those requests with `credentials: 'omit'` and
  `referrerPolicy: 'no-referrer'` without app bearer tokens. Keep private
  storage buckets private with RLS/service-role separation, still enforcing
  application-level ownership checks when using a privileged service role.
  Send `Cache-Control: no-store` on private JSON/session responses.
  [API design](api-design.md#authentication-and-security),
  [OWASP HTML5 Security](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html)
- Configure CORS where needed to permit only required browser origins, methods,
  and headers. CORS controls browser access to responses; the server still
  authorizes every protected request.
- Use `localStorage` only for non-sensitive preferences (such as theme or
  language) and `sessionStorage` only for non-sensitive tab-scoped UI state.
  Treat values read from either as untrusted. Keep credentials, private
  documents, findings, and sensitive responses out of Web Storage, IndexedDB,
  and persistent query or service worker caches.
- For logout, expiration, or account changes, stop old requests, release object
  URLs, and clear private caches, forms, drafts, and persisted state before
  showing another session. Scope account cache keys with nonsecret identifiers
  and keep data out of shared caches. Never assume closing a tab removes server
  files or downloads from a shared device.
  [State management](state-management.md#persistence-and-session-boundaries)

## Secrets and deployment

- Treat all client-delivered values, static assets, bundles, source maps,
  public realtime channels, and Storybook fixtures as public. In Vite, `VITE_*`
  values enter client builds through `import.meta.env`. Next.js can inline
  `NEXT_PUBLIC_*` values at build time. Any data passed to a Client Component or
  returned from an API or Server Action is also visible to its recipient. Keep
  private keys, service-role keys, signing keys, and connection strings out of
  Git, client config, logs, artifacts, and caches.
  [Vite environment variables](https://vite.dev/guide/env-and-mode),
  [Next.js environment variables](https://nextjs.org/docs/app/guides/environment-variables)
- Keep server credentials strictly in server runtime environment variables,
  document variable names in each app's committed `.env.example`, and ignore
  local `.env.local` files. Keep builds and tests runnable without live
  credentials. Use separate cloud environments for production and previews,
  enable webhook signature verification in production, and rotate exposed
  credentials promptly.

See [Architecture](architecture.md#release-workflow) for GitHub Actions
workflow permissions and each owning `apps/<app>/README.md` for app-specific
environment setup.

## Security headers and third-party integrations

Configure the following at the serving host or server. Committed Vercel,
Next.js, and Pages configurations define routing and builds; verify actual
response headers from each deployed host before reporting a protection as
active. CSP restricts what the browser can load and execute. HSTS instructs
browsers to use HTTPS on later visits for the lifetime of the policy.

| Control                   | What to configure and verify                                                                                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Content Security Policy   | Limit script and resource origins. Trial a report-only policy first where supported.                                                                                                 |
| Clickjacking              | Deliver CSP `frame-ancestors` as a response header. Allow only required frame parents. Use `X-Frame-Options` as a compatible fallback where appropriate.                             |
| Transport security        | Enforce HTTPS and use HSTS on hosts with stable HTTPS. Review any subdomain scope before enabling it.                                                                                |
| Browser data and features | Use `X-Content-Type-Options: nosniff` with correct MIME types, a restrictive `Referrer-Policy`, limited `Permissions-Policy`, and `Cache-Control: no-store` for sensitive responses. |

Validate each policy against Storybook's preview frame, static handoff pages,
Next.js scripts, and required API/storage/realtime connections. Verify whether
the static host can deliver custom response headers (a meta CSP cannot set
`frame-ancestors` or run in report-only mode). Strip signed URLs and private
identifiers from CSP reports before storing them.
[OWASP HTTP Headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html),
[Next.js CSP](https://nextjs.org/docs/app/guides/content-security-policy)

Review external scripts, SDKs, and frames for ownership, maintenance, data
access, and required browser permissions. Keep unrelated third-party code off
private workflow pages. Use pinned assets and subresource integrity when
supported for static external scripts. Sandbox frames and grant only the
capabilities they need. For `postMessage`, send to an exact target origin and
validate the incoming `origin`, expected `source`, and message schema before
acting. Share only the data the integration needs, keep tokens and private
documents out of third-party requests, and apply `rel="noopener noreferrer"` on
new-tab external links as appropriate.
[OWASP HTML5 Security](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html)

## Errors and logging

Return actionable UI messages or a safe generic fallback for unexpected errors.
Keep stack traces, provider responses, request objects, and private details on
the server and redact them before recording diagnostics. Allowlist event fields
such as operation, status, error category, and an opaque correlation ID. Omit
cookies, authorization headers, signed URLs, raw bodies, form values,
filenames, document content, and private findings. Apply the same rule to
browser console output, hosting/job diagnostics, CI logs, and any future
monitoring integration. The repository does not configure a dedicated browser
monitoring service.
[OWASP Logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

## Dependency and CI security

Use npm workspaces and the single root lockfile. Review a dependency's
publisher, maintenance, install scripts, transitive changes, and need before
adding it. Triage advisories by the affected version, reachable code, and
deployment impact. Update the owning workspace and lockfile, review the diff,
then run affected checks. Review any forced or breaking audit fix as an
intentional dependency upgrade rather than running `npm audit fix --force`
blindly.
[Coding standards](coding-standards.md#dependencies-and-review),
[npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/)

[CI](../.github/workflows/ci.yml) and the
[Pages build job](../.github/workflows/deploy.yml) use `contents: read`. The
Pages deploy job gets `pages: write` and `id-token: write` and follows
successful `main` push CI. Keep release credentials out of PR jobs, avoid
persisting checkout credentials where unused, and grant permissions only to the
jobs that need them. Prefer verified full commit SHAs with
`persist-credentials: false` when hardening workflow action references, with a
maintenance plan for updating them.
[GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use)

## Dependency overrides

When a transitive dependency has an active security advisory and a patched
version exists that a parent package range blocks, prefer a tightly scoped
entry in the root [package.json](../package.json) `overrides` field rather than
forcing a SemVer-major downgrade of build or runtime tooling:

- Scope each override to the blocking direct parent package when possible; use
  a top-level override only when multiple unrelated parents share the same safe
  patched SemVer line.
- Record the advisory identifier (GHSA/CVE) and removal condition (the upstream
  parent release that natively resolves the range) in the commit or PR.
- Keep temporary overrides only until upstream ranges select patched versions
  compatibly with the installed toolchain. Verify changes and removals with
  `npm audit --json --offline=false` (requiring registry access) and full
  repository checks (`lint`, `format:check`, `typecheck`, `test`, `build`).

## Security verification

- Use colocated Vitest and React Testing Library tests for safe UI messages,
  malformed responses, untrusted text and links, and session teardown. Use
  synthetic fixtures. Check that denied or expired sessions leave private
  content inaccessible in the UI and cancel old work.
  [Testing strategy](testing-strategy.md#frontend-validation)
- Verify backend access independently of React navigation—covering session
  ownership, expiry and revocation, cleanup, restricted database roles, and
  credential isolation on storage transfers. Exercise live cloud storage
  privacy, signing and cleanup, webhook verification, and response headers in
  an isolated deployment before relying on them.
  [Release checks](testing-strategy.md#release-checks)
- Consider dependency review and secret scanning with push protection if the
  repository host supports them. The committed workflows have no dedicated
  security scanning step; verify hosted repository settings separately.
  [GitHub dependency review](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-review),
  [GitHub secret scanning](https://docs.github.com/en/code-security/concepts/secret-security/secret-scanning)

## Security anti-patterns

- Treating route guards, client validation, submitted roles, or CORS as proof of
  authorization.
- Rendering unsanitized HTML, evaluating external strings, or using unchecked
  payload URLs for navigation or credentialed requests.
- Hardcoding secrets, persisting tokens in Web Storage, or forwarding raw
  errors or private payloads to logs.
- Adding unreviewed packages or scripts, ignoring applicable advisories, or
  broadening host permissions to work around configuration problems.

## Monorepo follow-up and incremental adoption

Track app-specific security findings (such as endpoint abuse limits or
dedicated origin isolation) in each owning `apps/<app>/README.md`. At the
monorepo level:

- **Response headers:** Committed [vercel.json](../vercel.json) and framework
  configs define routing and builds rather than a complete security-headers
  policy. Inventory live headers and verify approved CSP, framing, caching, and
  referrer behavior before enforcing a project-wide policy.
- **CI workflow and hosted repository controls:** Both [ci.yml](../.github/workflows/ci.yml)
  and [deploy.yml](../.github/workflows/deploy.yml) pin third-party actions to
  full commit SHAs with `persist-credentials: false` on checkout. Evaluate
  enabling hosted dependency review and secret scanning with push protection in
  repository settings.
