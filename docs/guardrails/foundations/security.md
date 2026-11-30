# React Security Guardrails

## Scope and ownership

Security owns cross-cutting browser and React trust-boundary guardrails: XSS and DOM sinks, external URL and internal/OAuth redirect validation, authentication/authorization/session/CSRF boundaries, browser storage/environment/bundle/URL exposure, browser isolation headers (`CSP`, `frame-ancestors`, `nosniff`, `Referrer-Policy`), `iframe`/`postMessage`/third-party code isolation, file upload/download safety, and SSR/RSC & dependency hygiene.

Library-specific enforcement remains in sibling guardrails ([React](../react-libraries/react.md), [Architecture](architecture.md), and [Zod](../framework-agnostic/zod.md), alongside [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md) when dedicated store/HTTP/cache libraries are used). For targeted reviews of changes touching trust boundaries, follow [React Web Security](../../../.agents/skills/react-web-security/SKILL.md).

## Guardrails

### Do

- **Prefer React text rendering and sanitize rich HTML or Markdown at the final render sink.** Render untrusted text as normal JSX (`{value}`), sanitize required rich HTML with `DOMPurify.sanitize(...)` immediately before `dangerouslySetInnerHTML`, configure Markdown renderers without raw HTML plugins (or sanitize with `rehype-sanitize`), and destructure explicit allowed props rather than spreading unvalidated objects (`{...untrusted}`) onto JSX elements.
- **Validate every external URL and internal/OAuth redirect.** Parse untrusted URLs with `new URL(...)`, allowlist `http:` and `https:` (rejecting `javascript:`, `data:`, and `vbscript:`), validate internal `returnTo`/callback paths against same-origin relative paths while rejecting `//` and `/\` backslash-normalized bypasses, and require `rel="noopener noreferrer"` on untrusted `target="_blank"` links (and `'noopener,noreferrer'` in `window.open`).
- **Enforce authentication, authorization, and tenant or resource ownership on the server.** Treat client route guards, hidden UI controls, disabled buttons, and client [Zod](../framework-agnostic/zod.md) validation strictly as UX—never as access control.
- **Protect sessions, OAuth flows, and credentialed requests.** Prefer `HttpOnly; Secure; SameSite` cookies (or a Backend-for-Frontend session) over bearer/refresh tokens in `localStorage` or `sessionStorage`; use OAuth 2.0 Authorization Code Flow with PKCE plus `state`/`nonce` verification (never Implicit flow); enforce CSRF protection on cookie-authenticated writes; never pass untrusted absolute URLs to credentialed `fetch` or Axios clients (`credentials: 'include'`, `withCredentials`, or `Authorization` headers) or reflect untrusted `Origin` headers with credentials; and clear client stores, query caches, and authenticated Service Worker `CacheStorage`/`IndexedDB` entries while broadcasting logout across open tabs (`BroadcastChannel` or `storage` events) on sign-out or account switch.
- **Treat client bundles, public env vars, and URLs as public:** keep server secrets, private API keys, tokens, credentials, and PII strictly server-side or redacted from client state, query keys, errors, and telemetry, and follow [Release & Deployment](release-and-deployment.md) for production source-map controls.
- **Harden browser isolation and third-party boundaries.** Configure strict Content Security Policy (avoiding `unsafe-inline`/`unsafe-eval` where feasible), `frame-ancestors` clickjacking defense via HTTP response headers (browsers ignore `frame-ancestors` inside `<meta http-equiv="Content-Security-Policy">`), `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`; restrict embeds with `iframe` `sandbox` and minimal `allow`; verify exact `event.origin` allowlists in `postMessage` listeners and pass explicit target origins (never `'*'` for sensitive data); and use Subresource Integrity (SRI) for external CDN scripts.
- **Handle file uploads and downloads safely.** Enforce MIME type, file size, and content validation on the server, never serve untrusted uploaded HTML or SVGs inline on the app origin, and revoke `URL.createObjectURL` handles when previews or downloads finish.
- **Guard SSR/RSC serialization, Server Actions, and dependency advisories.** Pass minimal DTOs across Server → Client boundaries (never raw DB/ORM records whose unrendered fields still serialize into public RSC payloads; pair with `import 'server-only'` in [Architecture](architecture.md)), treat every Server Action as a public HTTP endpoint with independent authn/authz and [Zod](../framework-agnostic/zod.md) input validation, avoid blindly forwarding client `Cookie`/`Authorization` headers onto third-party hosts or caching user-specific SSR HTML in shared caches (`Cache-Control: private, no-store`), escape `<`/`>`/`&` (or use `<script type="application/json">`) instead of raw `JSON.stringify` inside inline SSR `<script>` tags, and verify dependency advisories against installed versions and reachable code paths before upgrading.

### Don't

- **Never inject untrusted HTML/SVG or call unsafe DOM/eval sinks** (`dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval`, `new Function`) without verified sanitization at the final sink, and never spread unvalidated objects (`{...untrusted}`) onto JSX elements.
- **Never pass unvalidated user or API URLs** into `href`, `src`, `window.open`, or `window.location`, or trust naive `startsWith('/')` redirects without blocking `//` and `/\`.
- **Never store bearer/refresh tokens, credentials, or sensitive PII** in `localStorage`, `sessionStorage`, or persisted client stores, and never use the deprecated OAuth Implicit flow (`#access_token=`).
- **Never rely on client route guards, hidden controls, or client validation for authorization**, and never skip independent authn/authz and [Zod](../framework-agnostic/zod.md) validation inside Server Actions.
- **Never pass untrusted absolute URLs** into credentialed `fetch` or Axios clients.
- **Never trust `window.addEventListener('message', ...)`** without checking an exact `event.origin` allowlist, and never send sensitive data with `postMessage(payload, '*')`.
- **Never expose server secrets, private API keys, tokens, credentials, or PII** in `VITE_*`/`NEXT_PUBLIC_*` env vars, client bundles, RSC payloads, URL query strings, `queryKey`, raw UI error alerts, or unmasked telemetry/session-replay payloads.
- **Never leave stale authenticated user data** in client stores, query caches, Service Worker caches, or `IndexedDB` across logout or account switches.

## Minimal patterns

### Safe URL and internal redirect validation

```ts
export function toSafeHttpUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
}

export function toSafeInternalRedirect(
  raw: string | null | undefined,
  fallback = '/',
  baseOrigin = typeof window !== 'undefined' ? window.location.origin : '',
): string {
  if (!raw || !baseOrigin) return fallback;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) {
    return fallback;
  }
  try {
    const resolved = new URL(raw, baseOrigin);
    if (resolved.origin !== baseOrigin) return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}
```

### Final-sink HTML sanitization

```tsx
import DOMPurify from 'dompurify';

interface SafeHtmlProps {
  html: string;
  className?: string;
}

// Default to plain JSX text rendering ({text}); use SafeHtml only when rich HTML is required.
export function SafeHtml({ html, className }: SafeHtmlProps) {
  const sanitizedHtml = DOMPurify.sanitize(html);
  return <div className={className} dangerouslySetInnerHTML={{ __html: sanitizedHtml }} />;
}
```

### Origin-checked `postMessage` listener with Zod validation

```ts
import { useEffect, useRef } from 'react';
import type { z } from 'zod';

export function useTrustedOriginMessage<T>(
  allowedOrigins: readonly string[],
  schema: z.ZodType<T>,
  onMessage: (payload: T, origin: string) => void,
): void {
  const onMessageRef = useRef(onMessage);
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<unknown>) => {
      if (!allowedOrigins.includes(event.origin)) return;
      const parsed = schema.safeParse(event.data);
      if (!parsed.success) return;
      onMessageRef.current(parsed.data, event.origin);
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [allowedOrigins, schema]);
}
```

## Verification and references

- Unit-test `toSafeHttpUrl` and `toSafeInternalRedirect` with valid URLs alongside `javascript:`, `data:`, `//evil.com`, and `/\evil.com`; unit-test `SafeHtml` script/event-handler stripping, `useTrustedOriginMessage` origin rejection, and logout teardown of stores/caches.
- Inspect `vite build` output for unintended secret, env-var, or source-map exposure, and verify deployment HTTP headers (`Content-Security-Policy`, `Set-Cookie`, `X-Content-Type-Options`, `Referrer-Policy`).
- Skill and sibling references: [React Web Security](../../../.agents/skills/react-web-security/SKILL.md), [Architecture](architecture.md), [Release & Deployment](release-and-deployment.md), [Routing & URL State](routing-and-url-state.md), [Error Handling](error-handling.md), [Testing](testing.md), [React](../react-libraries/react.md), [Zod](../framework-agnostic/zod.md), [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md).
- Maintainer and standards docs: [OWASP Cross Site Scripting Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html), [OWASP Cross-Site Request Forgery Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html), [MDN Content Security Policy (CSP)](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP), [MDN Window.postMessage()](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage), [React dangerouslySetInnerHTML](https://react.dev/reference/react-dom/components/common#dangerously-setting-the-inner-html).
