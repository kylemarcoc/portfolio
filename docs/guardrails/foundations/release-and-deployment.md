# React Release and Deployment Guardrails

## Scope and ownership

Release and deployment owns host-agnostic HTTP cache policy (`index.html`, SSR document responses, and service worker entrypoints vs. content-hashed assets), SPA/SSR rewrite boundaries, public build-time vs. runtime environment separation, release SHA/version stamping, production source-map handling, and safe rollout transitions for service workers and rolling asset deployments.

Non-overlapping rules live in sibling docs and skills: [Routing & URL State](routing-and-url-state.md) owns client router 404 boundaries and search-param contracts; [Error Handling](error-handling.md) owns guarded one-time client stale-chunk reload recovery; [Security](security.md) owns CSP, CORS, secret protection, and session/cache clearing boundaries; [Performance](performance.md) owns bundle splitting and asset optimization; [Zod](../framework-agnostic/zod.md) owns boundary schema helpers for runtime env checks; and [React Release Verification](../../../.agents/skills/react-web-release-verification/SKILL.md) plus [React Production Debugging](../../../.agents/skills/react-web-production-debugging/SKILL.md) govern live deployment checks, incident diagnosis, and rollback procedures.

## Guardrails

### Do

- **Separate `Cache-Control` policies between entrypoints and content-hashed bundles:** serve `index.html`, public/unauthenticated SSR HTML documents, and service worker scripts (`sw.js`) with `Cache-Control: no-cache` (revalidating with the origin on each navigation; serve user-specific/authenticated SSR HTML with `Cache-Control: private, no-store` per [Security](security.md#guardrails)), while serving content-hashed JS, CSS, font, and image assets with `public, max-age=31536000, immutable`.
- **Enforce strict SPA and SSR rewrite boundaries:** configure static hosts and proxies to rewrite unknown navigation routes to the app shell only for HTML page requests—return genuine `404` responses (never `200 text/html`) for missing `.js`, `.css`, `.map`, media, or `/api/*` paths, and keep router `base` paths aligned with the host path.
- **Separate public build-time env from runtime/server configuration:** validate public build inputs (`VITE_*`, `NEXT_PUBLIC_*`) with [Zod](../framework-agnostic/zod.md) at startup, keep private credentials server-only ([Security](security.md)), and load mutable per-environment settings at runtime (or build per target) when one artifact promotes across environments.
- **Stamp every deployed artifact with a traceable release identifier:** embed the commit SHA or release version at build time (`VITE_APP_RELEASE` / meta tag / response header) so live checks, telemetry, and error logs identify the serving revision unambiguously.
- **Keep production source maps off public static paths when code is private:** emit hidden source maps (`sourcemap: 'hidden'` or equivalent), upload them to telemetry/artifact storage keyed by the release identifier, and block public `.map` delivery unless source visibility is intentional.
- **Coordinate asset retention and service worker updates across deploys:** retain prior-release hashed chunks long enough for active tabs to fetch lazy routes cleanly alongside [Error Handling](error-handling.md) recovery, and surface a non-disruptive reload prompt when a replacement service worker reaches `waiting` state.

### Don't

- **Never serve `index.html`, SSR entry responses, or `sw.js` with `immutable` or long `max-age` caching**, which traps returning sessions on stale asset manifests after a deploy.
- **Never rewrite all paths (`/* -> /index.html`) indiscriminately**, because returning `200 text/html` for missing `/assets/*.js` or `/api/*` requests breaks ES module loading and masks backend failures.
- **Never expose secrets in public build env vars** ([Security](security.md#guardrails)), and never promote a single build with hardcoded staging/production endpoints across stages.
- **Never expose unauthenticated `.map` files alongside confidential source code** or upload source maps without matching release tags.
- **Never trigger unconditional mid-session page reloads** via blind `skipWaiting()` + `clients.claim()` + `window.location.reload()`, which discards unsaved user work.
- **Never purge previous-release hashed chunks immediately on rollout** while active sessions still reference the prior entry document.

## Minimal patterns

### Host-agnostic HTTP cache and rewrite policy

| Request / resource                                     | `Cache-Control` header                                                                             | Missing-path / rewrite behavior                        |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Entry document (`index.html`, public SSR HTML)         | `no-cache` (`private, no-store` for user-specific SSR HTML per [Security](security.md#guardrails)) | Serve fresh document; resolve app routes here          |
| Service worker (`sw.js`)                               | `no-cache` (never `immutable`)                                                                     | Exact file or `404`; never rewrite to HTML             |
| Hashed assets (`/assets/*-[hash].js`, `.css`)          | `public, max-age=31536000, immutable`                                                              | Return `404` when absent—never `200 text/html`         |
| Missing static or map paths (`*.js`, `*.css`, `*.map`) | No cache (or short error cache)                                                                    | Genuine `404`; keep `.map` private by default          |
| API endpoints (`/api/*`)                               | Endpoint-specific (`no-store` for private data)                                                    | Proxy to backend / return JSON `404`—never SPA HTML    |
| Unknown app route (`/orders/42`)                       | Inherits entry HTML (`no-cache`)                                                                   | Rewrite HTML navigations to SPA shell (or SSR handler) |

### Traceable public release metadata at startup

```ts
import { z } from 'zod';

const releaseMetaSchema = z.object({
  VITE_APP_RELEASE: z.string().trim().min(1),
  VITE_APP_ENV: z.enum(['development', 'staging', 'production']),
});

export type ReleaseMetadata = {
  release: string;
  environment: 'development' | 'staging' | 'production';
};

export function parseReleaseMetadata(rawEnv: unknown): ReleaseMetadata {
  const result = releaseMetaSchema.safeParse(rawEnv);
  if (!result.success) {
    throw new Error('Missing or invalid public release metadata', { cause: result.error });
  }
  return {
    release: result.data.VITE_APP_RELEASE,
    environment: result.data.VITE_APP_ENV,
  };
}
```

### Non-disruptive service worker update hook

```ts
import { useCallback, useEffect, useRef, useState } from 'react';

export function useServiceWorkerUpdate() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const refreshingRef = useRef(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    let active = true;
    let hadController = Boolean(navigator.serviceWorker.controller);
    let registrationRef: ServiceWorkerRegistration | undefined;

    const handleControllerChange = () => {
      // Ignore first-install `clients.claim()` transitions so initial sessions never reload needlessly.
      if (!hadController) {
        hadController = true;
        return;
      }
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      window.location.reload();
    };

    const trackInstalling = (registration: ServiceWorkerRegistration) => {
      const installing = registration.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (active && installing.state === 'installed' && navigator.serviceWorker.controller) {
          setWaitingWorker(registration.waiting ?? installing);
        }
      });
    };

    const handleUpdateFound = () => {
      if (registrationRef) trackInstalling(registrationRef);
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    navigator.serviceWorker
      .getRegistration()
      .then((registration) => {
        if (!active || !registration) return;
        registrationRef = registration;
        if (registration.waiting) setWaitingWorker(registration.waiting);
        registration.addEventListener('updatefound', handleUpdateFound);
      })
      .catch(() => {
        // Ignore lookup failures in restricted storage or non-secure browsing contexts.
      });

    return () => {
      active = false;
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      registrationRef?.removeEventListener('updatefound', handleUpdateFound);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    waitingWorker?.postMessage({ type: 'SKIP_WAITING' });
  }, [waitingWorker]);

  return { updateAvailable: waitingWorker !== null, applyUpdate };
}
```

## Verification and references

- Inspect response headers on a live or preview build to confirm `no-cache` on entry HTML / `sw.js`, `immutable` on hashed chunks, real `404` responses for missing `/assets/missing.js` and `/api/missing` paths, expected `.map` access rules, and a visible deployed release identifier ([React Release Verification](../../../.agents/skills/react-web-release-verification/SKILL.md)).
- Test a cached prior-build session across a simulated rollout (chunk-load recovery and waiting service worker transition) before release sign-off ([React Production Debugging](../../../.agents/skills/react-web-production-debugging/SKILL.md)).
- Skill and sibling references: [React Release Verification](../../../.agents/skills/react-web-release-verification/SKILL.md), [React Production Debugging](../../../.agents/skills/react-web-production-debugging/SKILL.md), [Architecture](architecture.md), [Routing & URL State](routing-and-url-state.md), [Error Handling](error-handling.md), [Security](security.md), [Performance](performance.md), [Zod](../framework-agnostic/zod.md).
- Maintainer and standards docs: [MDN HTTP Caching (`Cache-Control`)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cache-Control), [MDN Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API), [Vite Building for Production](https://vite.dev/guide/build), [Vite Env Variables](https://vite.dev/guide/env-and-mode).
