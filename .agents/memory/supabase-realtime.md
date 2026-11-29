# Supabase Realtime transport and logging

## Serialize channel removal per topic and redact client error logs

- **Date:** 2026-11-21 (commits `3c5c83e`, `dd45e05`)
- **Scope:** `@portfolio/tic-tac-toe` online multiplayer and any workspace using `@supabase/supabase-js` (`^2.119.0`) Realtime channels
- **Evidence:** Commit `3c5c83e` resolved reconnect and room-switch races where overlapping `client.removeChannel()` and `client.channel(topic)` calls collided on the same topic or leaked sockets when `removeChannel` did not return `'ok'`; commit `dd45e05` fixed dev Realtime logger output exposing `apikey` and `access_token` values (`apps/tic-tac-toe/src/features/tic-tac-toe/api/supabase-realtime.ts` and `supabase-realtime.test.ts`).
- **Action:** Await any in-flight `removeChannel` promise for the same Realtime topic before opening a replacement channel, invoke fallback `channel.teardown?.()` when `removeChannel` does not resolve to `'ok'`, and route dev `realtime.logger` messages and payloads through `apikey` / `access_token` query-parameter and object-key redaction with bounded traversal depth.
- **Reassess when:** `@supabase/supabase-js` changes Realtime channel teardown or logger guarantees, or multiplayer moves off Supabase Realtime.
