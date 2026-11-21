import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { ONLINE_CHANNEL_PREFIX, ONLINE_LOBBY_CHANNEL } from '../constants/game-config';
import type {
  OnlineConnectionErrorCode,
  OnlineLobbyRoom,
  OnlineLobbyStatus,
  OnlineParticipant,
} from '../types/tic-tac-toe.types';
import {
  type OnlineMoveMessage,
  type OnlineNewRoundMessage,
  type OnlineProfileMessage,
  type OnlineSnapshotMessage,
  type OnlineSnapshotRequestMessage,
  parseBroadcastMove,
  parseBroadcastNewRound,
  parseBroadcastProfile,
  parseBroadcastSnapshot,
  parseBroadcastSnapshotRequest,
  parseLobbyPresenceState,
  parsePresenceState,
} from '../utils/online-protocol';

export interface SupabaseRealtimeConfig {
  url: string;
  publishableKey: string;
}

export interface OnlineRoomHandlers {
  onSubscribed: () => void;
  onPresenceSync: (participants: readonly OnlineParticipant[]) => void;
  onMove: (move: OnlineMoveMessage) => void;
  onNewRound: (message: OnlineNewRoundMessage) => void;
  onProfileUpdate: (profile: OnlineProfileMessage) => void;
  onSnapshot: (snapshot: OnlineSnapshotMessage) => void;
  onSnapshotRequest: (request: OnlineSnapshotRequestMessage) => void;
  onError: (code: OnlineConnectionErrorCode) => void;
}

export interface OnlineDisconnectOptions {
  skipUntrack?: boolean;
}

export interface OnlineRoomConnection {
  trackPresence: (participant: OnlineParticipant) => Promise<void>;
  sendMove: (move: OnlineMoveMessage) => Promise<void>;
  sendNewRound: (message: OnlineNewRoundMessage) => Promise<void>;
  sendProfileUpdate: (profile: OnlineProfileMessage) => Promise<void>;
  sendSnapshot: (snapshot: OnlineSnapshotMessage) => Promise<void>;
  sendSnapshotRequest: (request: OnlineSnapshotRequestMessage) => Promise<void>;
  disconnect: (options?: OnlineDisconnectOptions) => Promise<void>;
}

export interface OnlineLobbyHandlers {
  onRoomsSync: (rooms: readonly OnlineLobbyRoom[]) => void;
  onStatusChange?: (status: Exclude<OnlineLobbyStatus, 'idle'>) => void;
}

export interface OnlineLobbyConnection {
  advertiseRoom: (room: OnlineLobbyRoom) => Promise<void>;
  unadvertiseRoom: () => Promise<void>;
  disconnect: (options?: OnlineDisconnectOptions) => Promise<void>;
}

export interface OnlineRoomTransport {
  isConfigured: () => boolean;
  connect: (params: {
    roomCode: string;
    localParticipant: OnlineParticipant;
    handlers: OnlineRoomHandlers;
  }) => OnlineRoomConnection;
  connectLobby?: (params: {
    clientId: string;
    handlers: OnlineLobbyHandlers;
  }) => OnlineLobbyConnection;
}

interface EnvLike {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY?: string;
}

const PLACEHOLDER_HOST = 'your-project.supabase.co';
const PLACEHOLDER_KEYS = new Set([
  'your-supabase-publishable-key',
  'your-public-anon-or-publishable-key',
]);

const REALTIME_SECRET_PARAM_PATTERN = /([?&](?:apikey|access_token)=)[^&\s]+/gi;
const REALTIME_SECRET_KEYS = new Set(['access_token', 'apikey']);
const MAX_REDACTION_DEPTH = 6;

function redactRealtimeString(value: string): string {
  return value.replace(REALTIME_SECRET_PARAM_PATTERN, '$1REDACTED');
}

function redactRealtimeDetail(
  detail: unknown,
  seen: WeakSet<object> = new WeakSet(),
  depth = 0,
): unknown {
  if (typeof detail === 'string') {
    return redactRealtimeString(detail);
  }
  if (detail instanceof Error) {
    const redactedMessage = redactRealtimeString(detail.message);
    if (redactedMessage === detail.message) {
      return detail;
    }
    return `${detail.name}: ${redactedMessage}`;
  }
  if (!detail || typeof detail !== 'object') {
    return detail;
  }
  if (seen.has(detail) || depth >= MAX_REDACTION_DEPTH) {
    return '[REDACTED]';
  }
  seen.add(detail);

  if (Array.isArray(detail)) {
    let changed = false;
    const redactedItems = detail.map((item) => {
      const next = redactRealtimeDetail(item, seen, depth + 1);
      if (next !== item) {
        changed = true;
      }
      return next;
    });
    return changed ? redactedItems : detail;
  }

  const record = detail as Record<string, unknown>;
  let changed = false;
  const redactedRecord: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (REALTIME_SECRET_KEYS.has(key.toLowerCase())) {
      redactedRecord[key] = 'REDACTED';
      if (value !== 'REDACTED') {
        changed = true;
      }
      continue;
    }
    const next = redactRealtimeDetail(value, seen, depth + 1);
    redactedRecord[key] = next;
    if (next !== value) {
      changed = true;
    }
  }
  return changed ? redactedRecord : record;
}

function logRealtimeError(context: string, detail?: unknown): void {
  if (!import.meta.env.DEV) {
    return;
  }
  if (detail !== undefined) {
    console.error(`[tic-tac-toe] Supabase Realtime ${context}:`, redactRealtimeDetail(detail));
  } else {
    console.error(`[tic-tac-toe] Supabase Realtime ${context}`);
  }
}

let cachedClientKey = '';
let cachedClient: SupabaseClient | null = null;

function getDefaultEnv(): EnvLike {
  return {
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
  };
}

function resolvePublishableKey(env: EnvLike): string {
  const candidates = [env.VITE_SUPABASE_PUBLISHABLE_KEY, env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') {
      continue;
    }
    const trimmed = candidate.trim();
    if (trimmed && !PLACEHOLDER_KEYS.has(trimmed)) {
      return trimmed;
    }
  }
  return '';
}

/** Validates public Vite Supabase URL and publishable key configuration. */
export function readSupabaseRealtimeConfig(
  env: EnvLike = getDefaultEnv(),
): SupabaseRealtimeConfig | null {
  const rawUrl = typeof env.VITE_SUPABASE_URL === 'string' ? env.VITE_SUPABASE_URL.trim() : '';
  const rawKey = resolvePublishableKey(env);

  if (!rawUrl || !rawKey) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.username || parsed.password) {
    return null;
  }

  const isLocalHttp =
    parsed.protocol === 'http:' &&
    (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');

  if (parsed.protocol !== 'https:' && !isLocalHttp) {
    return null;
  }

  if (parsed.hostname === PLACEHOLDER_HOST) {
    return null;
  }

  return {
    url: parsed.origin,
    publishableKey: rawKey,
  };
}

async function resolveSupabaseClient(
  config: SupabaseRealtimeConfig,
  clientFactory?: (url: string, key: string) => SupabaseClient,
): Promise<SupabaseClient> {
  if (clientFactory) {
    return clientFactory(config.url, config.publishableKey);
  }

  const cacheKey = `${config.url}::${config.publishableKey}`;
  if (cachedClient && cachedClientKey === cacheKey) {
    return cachedClient;
  }

  const { createClient } = await import('@supabase/supabase-js');
  if (cachedClient && cachedClientKey === cacheKey) {
    return cachedClient;
  }

  cachedClient = createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    ...(import.meta.env.DEV
      ? {
          realtime: {
            logger: (kind: string, msg: string, data?: unknown) => {
              const hasErrorStatus =
                typeof data === 'object' &&
                data !== null &&
                'status' in data &&
                (data as { status?: unknown }).status === 'error';
              if (kind !== 'error' && !msg.startsWith('error ') && !hasErrorStatus) {
                return;
              }
              const safeMsg = String(redactRealtimeDetail(msg));
              if (data !== undefined) {
                console.error(
                  `[tic-tac-toe] Realtime ${kind}: ${safeMsg}`,
                  redactRealtimeDetail(data),
                );
              } else {
                console.error(`[tic-tac-toe] Realtime ${kind}: ${safeMsg}`);
              }
            },
          },
        }
      : {}),
  });
  cachedClientKey = cacheKey;
  return cachedClient;
}

export interface CreateSupabaseTransportOptions {
  readConfig?: () => SupabaseRealtimeConfig | null;
  clientFactory?: (url: string, key: string) => SupabaseClient;
}

async function removeSupabaseChannel(
  client: SupabaseClient | null,
  channel: RealtimeChannel,
  options: { shouldUntrack: boolean },
): Promise<void> {
  if (options.shouldUntrack) {
    try {
      await channel.untrack();
    } catch {
      // Ignore cleanup untrack failures on close.
    }
  }

  let status: unknown;
  try {
    status = await client?.removeChannel(channel);
  } catch {
    status = 'error';
  }

  if (status !== 'ok') {
    const channelWithTeardown = channel as RealtimeChannel & { teardown?: () => void };
    if (typeof channelWithTeardown.teardown === 'function') {
      try {
        channelWithTeardown.teardown();
      } catch {
        // Ignore cleanup teardown failures on close.
      }
    }
  }
}

/** Creates a Supabase Realtime Broadcast + Presence transport for 2-player rooms. */
export function createSupabaseRoomTransport(
  options: CreateSupabaseTransportOptions = {},
): OnlineRoomTransport {
  const readConfig = options.readConfig ?? (() => readSupabaseRealtimeConfig());
  const pendingRemovals = new Map<string, Promise<void>>();

  const waitForPendingRemoval = async (topic: string): Promise<void> => {
    while (true) {
      const pending = pendingRemovals.get(topic);
      if (!pending) {
        return;
      }
      await pending;
    }
  };

  return {
    isConfigured: () => readConfig() !== null,

    connect: ({ roomCode, localParticipant, handlers }) => {
      const config = readConfig();
      if (!config) {
        queueMicrotask(() => handlers.onError('missing_config'));
        return {
          trackPresence: async () => undefined,
          sendMove: async () => undefined,
          sendNewRound: async () => undefined,
          sendProfileUpdate: async () => undefined,
          sendSnapshot: async () => undefined,
          sendSnapshotRequest: async () => undefined,
          disconnect: async () => undefined,
        };
      }

      const topic = `${ONLINE_CHANNEL_PREFIX}${roomCode}`;
      let disposed = false;
      let subscribed = false;
      let hasTrackedPresence = false;
      let terminalErrorReported = false;
      let latestPresence = localParticipant;
      let activeClient: SupabaseClient | null = null;
      let activeChannel: RealtimeChannel | null = null;
      let disconnectPromise: Promise<void> | null = null;

      const teardownConnection = (teardownOptions: OnlineDisconnectOptions = {}): Promise<void> => {
        if (disconnectPromise) {
          return disconnectPromise;
        }
        disposed = true;
        const channelToClose = activeChannel;
        const clientToClose = activeClient;
        const shouldUntrack = !teardownOptions.skipUntrack && subscribed && hasTrackedPresence;
        subscribed = false;
        activeChannel = null;
        activeClient = null;
        if (!channelToClose) {
          disconnectPromise = Promise.resolve();
          return disconnectPromise;
        }

        const removalPromise = removeSupabaseChannel(clientToClose, channelToClose, {
          shouldUntrack,
        }).finally(() => {
          if (pendingRemovals.get(topic) === removalPromise) {
            pendingRemovals.delete(topic);
          }
        });
        pendingRemovals.set(topic, removalPromise);
        disconnectPromise = removalPromise;
        return removalPromise;
      };

      const attachToClient = (supabase: SupabaseClient) => {
        if (disposed) {
          return;
        }
        activeClient = supabase;
        const channel: RealtimeChannel = supabase.channel(topic, {
          config: {
            broadcast: { self: false, ack: true },
            presence: { key: localParticipant.clientId, enabled: true },
          },
        });
        activeChannel = channel;

        channel.on('presence', { event: 'sync' }, () => {
          if (disposed) return;
          const participants = parsePresenceState(channel.presenceState());
          handlers.onPresenceSync(participants);
        });

        channel.on('broadcast', { event: 'move' }, (envelope) => {
          if (disposed) return;
          const parsed = parseBroadcastMove(envelope.payload);
          if (parsed) {
            handlers.onMove(parsed);
          }
        });

        channel.on('broadcast', { event: 'new_round' }, (envelope) => {
          if (disposed) return;
          const parsed = parseBroadcastNewRound(envelope.payload);
          if (parsed) {
            handlers.onNewRound(parsed);
          }
        });

        channel.on('broadcast', { event: 'player_profile' }, (envelope) => {
          if (disposed) return;
          const parsed = parseBroadcastProfile(envelope.payload);
          if (parsed) {
            handlers.onProfileUpdate(parsed);
          }
        });

        channel.on('broadcast', { event: 'room_snapshot' }, (envelope) => {
          if (disposed) return;
          const parsed = parseBroadcastSnapshot(envelope.payload);
          if (parsed) {
            handlers.onSnapshot(parsed);
          }
        });

        channel.on('broadcast', { event: 'request_snapshot' }, (envelope) => {
          if (disposed) return;
          const parsed = parseBroadcastSnapshotRequest(envelope.payload);
          if (parsed) {
            handlers.onSnapshotRequest(parsed);
          }
        });

        channel.subscribe((status, err) => {
          if (disposed) return;

          if (status === 'SUBSCRIBED') {
            subscribed = true;
            terminalErrorReported = false;
            if (localParticipant.rolePreference === 'host') {
              hasTrackedPresence = true;
              void channel.track(latestPresence).catch((trackError: unknown) => {
                logRealtimeError('presence track failed', trackError);
                if (!disposed) {
                  handlers.onError('channel_error');
                }
              });
            }
            handlers.onSubscribed();
            return;
          }

          if (status === 'TIMED_OUT') {
            subscribed = false;
            terminalErrorReported = true;
            logRealtimeError('subscription timed out', err);
            handlers.onError('timed_out');
            return;
          }

          if (status === 'CHANNEL_ERROR') {
            subscribed = false;
            terminalErrorReported = true;
            logRealtimeError('channel error', err);
            handlers.onError('channel_error');
            return;
          }

          if (status === 'CLOSED') {
            subscribed = false;
            if (terminalErrorReported) {
              return;
            }
            logRealtimeError('channel closed', err);
            handlers.onError('disconnected');
          }
        });
      };

      if (options.clientFactory && !pendingRemovals.has(topic)) {
        attachToClient(options.clientFactory(config.url, config.publishableKey));
      } else {
        void (async () => {
          await waitForPendingRemoval(topic);
          if (disposed) {
            return;
          }
          const supabase = options.clientFactory
            ? options.clientFactory(config.url, config.publishableKey)
            : await resolveSupabaseClient(config);
          attachToClient(supabase);
        })().catch((clientError: unknown) => {
          logRealtimeError('client initialization failed', clientError);
          if (!disposed) {
            handlers.onError('channel_error');
          }
        });
      }

      const safeBroadcast = async (event: string, payload: unknown) => {
        if (disposed || !subscribed || !activeChannel) {
          return;
        }
        try {
          const response = await activeChannel.send({
            type: 'broadcast',
            event,
            payload,
          });
          if (response === 'error' && !disposed) {
            handlers.onError('channel_error');
          } else if (response === 'timed out' && !disposed) {
            handlers.onError('timed_out');
          }
        } catch {
          if (!disposed) {
            handlers.onError('channel_error');
          }
        }
      };

      return {
        trackPresence: async (participant) => {
          latestPresence = participant;
          if (disposed || !subscribed || !activeChannel) {
            return;
          }
          try {
            hasTrackedPresence = true;
            await activeChannel.track(participant);
          } catch {
            if (!disposed) {
              handlers.onError('channel_error');
            }
          }
        },
        sendMove: async (move) => safeBroadcast('move', move),
        sendNewRound: async (message) => safeBroadcast('new_round', message),
        sendProfileUpdate: async (profile) => safeBroadcast('player_profile', profile),
        sendSnapshot: async (snapshot) => safeBroadcast('room_snapshot', snapshot),
        sendSnapshotRequest: async (request) => safeBroadcast('request_snapshot', request),
        disconnect: (disconnectOptions) => teardownConnection(disconnectOptions),
      };
    },

    connectLobby: ({ clientId, handlers }) => {
      const config = readConfig();
      if (!config) {
        queueMicrotask(() => handlers.onStatusChange?.('error'));
        return {
          advertiseRoom: async () => undefined,
          unadvertiseRoom: async () => undefined,
          disconnect: async () => undefined,
        };
      }

      const topic = ONLINE_LOBBY_CHANNEL;
      let disposed = false;
      let subscribed = false;
      let hasTracked = false;
      let pendingRoom: OnlineLobbyRoom | null = null;
      let activeClient: SupabaseClient | null = null;
      let activeChannel: RealtimeChannel | null = null;
      let disconnectPromise: Promise<void> | null = null;

      handlers.onStatusChange?.('connecting');

      const teardownConnection = (teardownOptions: OnlineDisconnectOptions = {}): Promise<void> => {
        if (disconnectPromise) {
          return disconnectPromise;
        }
        disposed = true;
        pendingRoom = null;
        const channelToClose = activeChannel;
        const clientToClose = activeClient;
        const shouldUntrack = !teardownOptions.skipUntrack && subscribed && hasTracked;
        subscribed = false;
        activeChannel = null;
        activeClient = null;
        if (!channelToClose) {
          disconnectPromise = Promise.resolve();
          return disconnectPromise;
        }

        const removalPromise = removeSupabaseChannel(clientToClose, channelToClose, {
          shouldUntrack,
        }).finally(() => {
          if (pendingRemovals.get(topic) === removalPromise) {
            pendingRemovals.delete(topic);
          }
        });
        pendingRemovals.set(topic, removalPromise);
        disconnectPromise = removalPromise;
        return removalPromise;
      };

      const attachToClient = (supabase: SupabaseClient) => {
        if (disposed) {
          return;
        }
        activeClient = supabase;
        const channel: RealtimeChannel = supabase.channel(topic, {
          config: {
            presence: { key: clientId, enabled: true },
          },
        });
        activeChannel = channel;

        channel.on('presence', { event: 'sync' }, () => {
          if (disposed) return;
          handlers.onRoomsSync(parseLobbyPresenceState(channel.presenceState()));
        });

        channel.subscribe((status, err) => {
          if (disposed) return;

          if (status === 'SUBSCRIBED') {
            subscribed = true;
            handlers.onStatusChange?.('connected');
            handlers.onRoomsSync(parseLobbyPresenceState(channel.presenceState()));
            if (pendingRoom !== null) {
              hasTracked = true;
              void channel.track(pendingRoom).catch((trackError: unknown) => {
                logRealtimeError('lobby presence track failed', trackError);
              });
            }
            return;
          }

          if (status === 'TIMED_OUT' || status === 'CHANNEL_ERROR' || status === 'CLOSED') {
            subscribed = false;
            logRealtimeError(`lobby channel ${status.toLowerCase()}`, err);
            handlers.onStatusChange?.('error');
          }
        });
      };

      if (options.clientFactory && !pendingRemovals.has(topic)) {
        attachToClient(options.clientFactory(config.url, config.publishableKey));
      } else {
        void (async () => {
          await waitForPendingRemoval(topic);
          if (disposed) {
            return;
          }
          const supabase = options.clientFactory
            ? options.clientFactory(config.url, config.publishableKey)
            : await resolveSupabaseClient(config);
          attachToClient(supabase);
        })().catch((clientError: unknown) => {
          logRealtimeError('lobby client initialization failed', clientError);
          if (!disposed) {
            handlers.onStatusChange?.('error');
          }
        });
      }

      return {
        advertiseRoom: async (room) => {
          pendingRoom = room;
          if (disposed || !subscribed || !activeChannel) {
            return;
          }
          try {
            hasTracked = true;
            await activeChannel.track(room);
          } catch (trackError: unknown) {
            logRealtimeError('lobby presence track failed', trackError);
          }
        },
        unadvertiseRoom: async () => {
          pendingRoom = null;
          if (disposed || !subscribed || !hasTracked || !activeChannel) {
            return;
          }
          hasTracked = false;
          try {
            await activeChannel.untrack();
          } catch {
            // Ignore cleanup untrack failures.
          }
        },
        disconnect: (disconnectOptions) => teardownConnection(disconnectOptions),
      };
    },
  };
}

export const defaultSupabaseRoomTransport: OnlineRoomTransport = createSupabaseRoomTransport();
