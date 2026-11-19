# Security

Use least privilege and deny access by default. Treat browser input, external
API data, files, URLs, and events as untrusted. Verify each protected operation
where the data is read or changed, and layer private storage, safe rendering,
and deployment controls around that check. Keep security policy with the owning
app and keep privileged code behind the server boundary. [OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)

| Concern            | Frontend responsibility                                      | Server or hosting responsibility                                     |
| ------------------ | ------------------------------------------------------------ | -------------------------------------------------------------------- |
| Session and access | Show the current session state, guide navigation, clear data | Verify credentials and expiry, enforce resource ownership            |
| Data and files     | Render safe text, validate for usability, minimize retention | Validate inputs and files, scope reads and writes, limit exposure    |
| Requests           | Send credentials only to their intended endpoint             | Enforce permissions, set CORS and CSRF policy, limit costly requests |
| Secrets and errors | Use public configuration and safe UI messages                | Hold credentials, redact diagnostics, return safe error contracts    |
| Browser policies   | Use approved destinations, sources, and embed permissions    | Serve HTTPS and applicable security and cache headers                |

The portfolio and storefront are public Vite apps. The contact form opens an
encoded `mailto:` draft with a configured recipient, and storefront calls the
public DummyJSON demo API without application credentials. The portfolio game
uses browser-side [Supabase Realtime](#portfolio-realtime). Storybook is a
public static catalog. The Next.js 16 sanitiser processes private session data
and keeps its Supabase and Inngest integrations in server code.
[Architecture](architecture.md#application-layers-and-dependency-rules), [Feature structure](feature-structure.md#boundaries-and-public-apis)

## Authentication and authorization

Sanitiser starts an anonymous capability session. Session creation is public
and there is no account login, role picker, or refresh token. The browser holds
the session ID and random bearer token in memory. The server stores the token's
hash, compares it in constant time, and extends the one-hour idle deadline on
successful authorization. Opening a new workflow after reload or expiry creates
a new capability. **Clear session and files** requests revocation and resets the local
workflow after success or an already expired session. [Session check](../apps/sanitiser/src/features/workflow/data.ts), [Token verification](../apps/sanitiser/src/server/auth.ts), [Workflow hook](../apps/sanitiser/src/features/workflow/hooks/use-sanitiser-workflow.ts)

- Call the shared session check from protected Server Actions and HTTP route
  handlers through the owning feature. Scope document, job, preview, and export
  access to the authorized session. Use server-verified membership or permissions
  if roles are added. Route guards and hidden actions guide the UI. Treat client
  role claims and session or resource identifiers as untrusted inputs.
- On an application `401`, stop protected work and prompt for a new session or
  sign-in if the feature has accounts. Handle `403` as access denied without
  retrying under the same permissions. Preserve the endpoint's deliberate
  `404` behavior for unknown or undisclosed resources. Keep auth failures
  free of private resource details. [API design](api-design.md#runtime-validation-and-errors)
- Preserve the anonymous bearer flow. For future same-origin account login,
  prefer a server-issued `Secure`, `HttpOnly` cookie with a narrow scope and an
  appropriate `SameSite` policy. Rotate the session on sign-in or privilege
  change, bound idle and absolute lifetimes, and revoke it on logout. Apply
  server-side CSRF protection to cookie-authenticated writes and keep safe
  HTTP methods read-only. Use the framework's supported protection or a
  server-validated CSRF token, with origin checks where appropriate. Next.js
  Server Action origin checks complement application authorization. [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [OWASP CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html), [Next.js Data Security](https://nextjs.org/docs/app/guides/data-security)

## XSS prevention and input validation

Render external strings as JSX text. Keep untrusted data out of raw HTML sinks,
inline script, and JavaScript evaluation. If a feature genuinely needs rich HTML,
use a maintained sanitizer with a narrow allowlist before rendering. Keep the
sanitizer updated and avoid modifying sanitized markup afterward. Input shape
validation and safe output handling address different risks. Validate each URL's
scheme and, when its purpose has known destinations, its exact origin. [React DOM](https://react.dev/reference/react-dom/components/common#dangerously-setting-the-inner-html), [OWASP XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)

For external links with known destinations, parse the input and use a trusted
configuration for the allowed origins. Render the label as text even when the
destination is rejected.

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

Use controlled destinations for internal redirects and a configured recipient
with encoded fields for `mailto:`. Validate responses from `unknown` before
using them for navigation, authenticated requests, or private file transfers.
Use existing Zod 4 schemas in Sanitiser for structured data and focused runtime
checks for small contracts. Validate again on the server and enforce type,
size, ownership, and workflow state independently. The Sanitiser checks uploaded
size and PDF header before processing, and the renderer enforces page and
pixel limits. A PDF header only identifies likely file format. [Coding standards](coding-standards.md#typescript), [API design](api-design.md#runtime-validation-and-errors), [OWASP File Upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)

## API communication and browser storage

- Require HTTPS in production. Send the workflow bearer only to the intended
  same-origin Sanitiser operation. Construct the route locally or validate its
  origin and expected path before adding credentials. Reject unexpected redirects
  on credentialed calls. Keep tokens out of navigable URLs, router state, and
  query keys. Storage-signed URLs are scoped, short-lived exceptions. Treat the
  entire URL as a credential.
- Validate the exact approved Storage origin before a signed upload or download.
  Use `credentials: 'omit'` and `referrerPolicy: 'no-referrer'` on that separate
  request. Keep the session bearer and service role key on their respective
  sides of the app boundary. Configure CORS where needed to permit only the
  required browser origins, methods, and headers when the hosting service supports
  that policy. CORS controls browser access to responses. The server still
  authorizes every protected request. [API design](api-design.md#authentication-and-security), [OWASP HTML5 Security](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html)
- Use `localStorage` for non-sensitive preferences such as the portfolio theme
  and language. Use `sessionStorage` only for similarly non-sensitive data
  that should be scoped to the tab. Treat values read from either as untrusted.
  Keep credentials, PDFs, findings, and private responses out of Web Storage,
  IndexedDB, and persistent query or service worker caches.
- For logout, expiration, or account changes, stop old requests, release object
  URLs, and clear private caches, forms, drafts, and persisted state before
  showing another session. Scope account cache keys with nonsecret identifiers
  and keep data out of shared caches. Never assume closing a tab removes server
  files or downloads from a shared device. [State management](state-management.md#persistence-and-session-boundaries)

## Secrets and deployment

- Treat all client-delivered values, static assets, bundles, source maps, and
  Storybook fixtures as public. In Vite, `VITE_*` values enter client builds
  through `import.meta.env`. The Vite apps explicitly expose the nonsecret
  `VERCEL` flag. Next.js can inline `NEXT_PUBLIC_*` values at build time. Any
  data passed to a Client Component or returned from an API or Server Action
  is also visible to its recipient. Keep private keys, credentials, and
  connection strings out of Git, client config, logs, artifacts, and caches.
  [Vite environment variables](https://vite.dev/guide/env-and-mode), [Next.js environment variables](https://nextjs.org/docs/app/guides/environment-variables)
- Configure the sanitiser's Supabase and Inngest credentials in the server
  runtime. Its local environment files are ignored, and the committed
  [environment template](../apps/sanitiser/.env.example) documents the variable
  names. Builds and tests can run without live credentials. Use separate cloud
  environments for production and previews. Keep `INNGEST_DEV` local and use
  the SDK's signing configuration in production. Rotate exposed credentials
  promptly and inspect access logs using redacted diagnostics. [Inngest signing keys](https://www.inngest.com/docs/platform/signing-keys)

See the [sanitiser deployment instructions](../apps/sanitiser/README.md#deploy-on-vercel)
for runtime configuration and [Architecture](architecture.md#release-workflow)
for GitHub Actions workflow permissions.

## Portfolio Realtime

Set only the public Supabase project URL and publishable key in the portfolio's
Vite environment. Keep secret and service-role keys server-side. The game uses
unauthenticated Realtime channels. Room visibility controls lobby discovery
only. Treat room codes, player names and colors, and game messages as public
game data. Keep credentials and sensitive data out of invites, player profiles,
and Realtime payloads. [Environment template](../apps/portfolio/.env.example), [Realtime adapter](../apps/portfolio/src/features/tic-tac-toe/api/supabase-realtime.ts)

## Sanitiser session and file ownership

- The committed [database schema](../apps/sanitiser/supabase/schema.sql) declares
  the bucket private, enables row-level security on workflow tables, and reserves
  workflow table and RPC access for the backend service role. Verify the applied
  schema and bucket settings on each cloud environment. Session ownership still
  needs application checks because the service role is privileged.
- Upload with an authorized, insert-only signed URL. Verify actual file size and
  the PDF header on finalization. The server authorizes preview and export
  requests before issuing 60-second signed URLs. The browser sends the session
  token on the app request and uses the returned signed URL for Storage. The
  [server page](../apps/sanitiser/src/app/page.tsx) passes `getPrivateStorageBaseUrl()`
  derived from `SUPABASE_URL`, and the
  [workflow client](../apps/sanitiser/src/features/workflow/client.ts) validates
  session, job, and page identifiers, file-transfer JSON payloads with Zod, signed
  Storage URLs against that HTTPS base URL and session path, and the expected
  export route before transferring bytes or sending credentials. A
  previously issued URL can remain usable until expiry or object removal. The
  JSON route helpers send `Cache-Control: no-store`, and the browser bypasses
  its cache for file downloads. Verify actual Storage response caching
  separately. [JSON helpers](../apps/sanitiser/src/lib/http-responses.ts), [Supabase private buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals)
- Clear-session revokes access first and deletes existing files. Inactive
  sessions expire after one hour. Scheduled cleanup retries removal and retains
  expired session records for three additional hours to find late uploads and
  job artifacts. Actual deletion timing depends on successful cleanup.
- PDF contents and findings stay out of Inngest event payloads. Both the built-in
  sample and user uploads follow the same backend workflow. Keep bearer tokens,
  signed URLs, document content, and findings out of logs and telemetry.

See [Workflow and ownership](../apps/sanitiser/README.md#workflow-and-ownership)
for cleanup and retry semantics.

## Sanitiser output and review

The PDF engine detects patterns in selectable text, including email, phone
numbers, labelled names, postal addresses, and dates of birth. It has no OCR and
can miss sensitive details. Preserve whole-document review and explicit approval.
The exported PDF is rebuilt from page images. Selected matches use the approved
replacement or redaction, and unselected or excluded findings retain their
appearance. The PDF omits searchable text, interactive controls, and original
metadata. The JSON review plan contains the original matched text. Treat
previews, exported files, and review plans as sensitive until reviewed. Clearing
the session cannot remove files already saved to the device.

## Security headers and third-party integrations

Configure the following at the serving host or server. The committed Vercel,
Next.js, and Pages configurations define routing and builds. They do not
establish a project-wide policy for these headers. Verify the response from each
deployed host before reporting a protection as active. CSP restricts what
the browser can load and execute. HSTS instructs browsers to use HTTPS on
later visits for the lifetime of the policy.

| Control                   | What to configure and verify                                                                                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Content Security Policy   | Limit script and resource origins. Trial a report-only policy first where supported.                                                                                                 |
| Clickjacking              | Deliver CSP `frame-ancestors` as a response header. Allow only required frame parents. Use `X-Frame-Options` as a compatible fallback where appropriate.                             |
| Transport security        | Enforce HTTPS and use HSTS on hosts with stable HTTPS. Review any subdomain scope before enabling it.                                                                                |
| Browser data and features | Use `X-Content-Type-Options: nosniff` with correct MIME types, a restrictive `Referrer-Policy`, limited `Permissions-Policy`, and `Cache-Control: no-store` for sensitive responses. |

Validate each policy against Storybook's preview frame, the Pages Sanitiser
handoff, Next.js scripts, and the required Storage and catalog requests. Verify
whether the Pages host can deliver the desired response headers. A meta CSP
has limited scope and cannot set `frame-ancestors` or run in report-only mode.
Apply Vercel or Next.js response configuration where supported and verify the
final response after routing. Review CSP report destinations and strip signed
URLs and private identifiers before storing reports. [OWASP HTTP Headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html), [Next.js CSP](https://nextjs.org/docs/app/guides/content-security-policy)

Review external scripts, SDKs, and frames for ownership, maintenance, data
access, and required browser permissions. Keep unrelated third-party code off
private workflow pages. Use pinned assets and subresource integrity when
supported for static external scripts. Sandbox frames and grant only the
capabilities they need. For `postMessage`, send to an exact target origin and
validate the incoming `origin`, expected `source`, and message schema before
acting. Share only the data the integration needs. Keep tokens and documents
out of third-party requests and use new-tab opener and referrer protections
for external links as appropriate. [OWASP HTML5 Security](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html)

## Errors and logging

Return actionable UI messages or a safe generic fallback for unexpected errors.
Keep stack traces, provider responses, request objects, and private details on
the server and redact them before recording diagnostics. Allowlist event fields
such as operation, status, error category, and an opaque correlation ID. Omit
cookies, authorization headers, signed URLs, raw bodies, contact-form values,
filenames, document content, and findings. Apply the same rule to browser
console output, Vercel and Inngest diagnostics, CI logs, and any future
monitoring integration. The repository does not configure a dedicated browser
monitoring service. [OWASP Logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

## Dependency and CI security

Use npm workspaces and the root lockfile. Review a dependency's publisher,
maintenance, install scripts, transitive changes, and need before adding it.
Triage advisories by the affected version, reachable code, and deployment
impact. Update the owning workspace and lockfile, review the diff, then run
affected checks. Review any forced or breaking audit fix as a dependency
upgrade. [Coding standards](coding-standards.md#dependencies-and-review), [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/)

[CI](../.github/workflows/ci.yml) and the [Pages build job](../.github/workflows/deploy.yml)
use `contents: read`. The Pages deploy job gets `pages: write` and `id-token: write`
and follows successful `main` push CI. Keep release credentials out of PR jobs,
avoid persisting checkout credentials where unused, and grant permissions only
to the jobs that need them. CI pins its actions to full commit SHAs and sets
`persist-credentials: false`, while the Pages workflow still uses version tags
without `persist-credentials: false`. Prefer verified full commit SHAs when
hardening workflow references, with a maintenance plan for updating them.
[GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use)

## Dependency overrides

- The [root manifest](../package.json) overrides Storybook's docgen plugin to
  use patched `glob` for the [cancellation advisory](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)
  and resolve patched `minimatch` for the
  [resource consumption advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249).
  Recheck the plugin's TypeScript peer range before upgrading it.
- The Inngest override selects patched Zod 4, which provides its `zod/v3` import.
  The `rimraf` override selects patched `glob` for the telemetry dependency chain.
- Keep the overrides until the upstream ranges select patched versions and
  remain compatible with the installed toolchain. Verify removal with
  `npm audit --json --offline=false` and the affected Storybook or sanitiser
  checks. Audit verification requires registry access.

## Security verification

- Use colocated Vitest and React Testing Library tests for safe UI messages,
  malformed responses, untrusted text and links, and session teardown. Use
  synthetic fixtures. Check that denied or expired sessions leave private
  content inaccessible in the UI and cancel old work. [Testing strategy](testing-strategy.md#frontend-validation)
- Verify backend access independently of React navigation. Existing Sanitiser
  tests cover session ownership, expiry and revocation, cleanup, restricted
  database roles, and credential handling on Storage downloads. Workflow tests
  use PGlite with simulated Storage and event delivery. Exercise cloud Storage
  privacy, signing and cleanup, webhook verification, and response policies in
  an isolated deployment before relying on them. [Workflow tests](../apps/sanitiser/src/features/workflow/workflow.test.ts), [Client tests](../apps/sanitiser/src/features/workflow/client.test.ts), [Release checks](testing-strategy.md#release-checks)
- Consider dependency review and secret scanning with push protection if the
  repository supports them. The committed workflows have no dedicated security
  scanning step. Verify hosted repository settings separately. [GitHub dependency review](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-review), [GitHub secret scanning](https://docs.github.com/en/code-security/concepts/secret-security/secret-scanning)

## Security anti-patterns

- Treating route guards, client validation, submitted roles, or CORS as proof of
  authorization.
- Rendering unsanitized HTML, evaluating external strings, or using unchecked
  payload URLs for navigation or credentialed requests.
- Hardcoding secrets, persisting tokens in Web Storage, or forwarding raw
  errors or private payloads to logs.
- Adding unreviewed packages or scripts, ignoring applicable advisories, or
  broadening host permissions to work around configuration problems.

## Current findings and incremental adoption

The following gaps are visible in source or committed configuration. Priority
reflects potential impact and current trust boundaries. This documentation
review confirmed no exploitable vulnerability. Live configuration, exposure,
and any actual credential or document disclosure remain unverified.

| Priority                    | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                           | Follow-up and owner                                                                                                                                                                                                                           |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| High for broader public use | [Session creation and job scheduling](../apps/sanitiser/src/features/workflow/service.ts) lack app-side abuse limits. [Job concurrency](../apps/sanitiser/src/features/workflow/jobs.ts) limits concurrent processing.                                                                                                                                                                                                                             | Backend or host owners should set measured limits for session creation, uploads, and expensive operations before broader use. Verify any existing provider rules, define quotas and retention targets, and monitor cleanup failures.          |
| Medium                      | [Storefront adapter](../apps/storefront/src/features/cart/api/cartApi.ts) forwards external image URLs to [ProductCard](../apps/storefront/src/features/cart/components/ProductCard.tsx) without URL scheme/origin validation. (Diagnostics in the adapter and [cart workflow](../apps/storefront/src/features/cart/hooks/useCartWorkflow.ts) now log sanitized `getSafeErrorSummary` metadata, and response shapes are validated from `unknown`.) | Frontend owners should validate image URL schemes/origins and use a safe image fallback when expanding catalog sources. The current demo requests use public data.                                                                            |
| Medium                      | [Next.js config](../apps/sanitiser/next.config.ts) and [Vercel config](../vercel.json) do not define a complete headers policy. The combined host serves public apps and the private workflow on the same origin.                                                                                                                                                                                                                                  | Deployment owners should inventory live headers and decide whether to isolate Sanitiser on its own origin. Verify approved script and frame sources, private response caching, and referrer behavior before enforcing a policy.               |
| Medium                      | [Pages deployment](../.github/workflows/deploy.yml) uses tag-based actions without `persist-credentials: false`, and neither [CI](../.github/workflows/ci.yml) nor Pages defines a dedicated dependency or secret scanning step.                                                                                                                                                                                                                   | CI owners should pin Pages actions to full commit SHAs, disable unused checkout credential persistence in `deploy.yml`, and verify enabled repository alerts. Decide how to triage, block, and track findings before adding a blocking check. |

Verify private bucket policy, environment separation, Inngest signing and
cleanup, and public-host header support before expanding private data usage.
Keep account login, cookie migration, absolute session lifetimes, and stronger
file isolation as separate decisions driven by deployment and product needs.
Bring each change in through the existing feature boundary with targeted tests.
