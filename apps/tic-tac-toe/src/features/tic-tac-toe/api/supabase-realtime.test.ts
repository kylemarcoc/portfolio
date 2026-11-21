import type { SupabaseClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseRoomTransport, readSupabaseRealtimeConfig } from './supabase-realtime';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('readSupabaseRealtimeConfig', () => {
  it('returns normalized config for valid https or localhost URLs and rejects invalid or placeholder inputs', () => {
    expect(
      readSupabaseRealtimeConfig({
        VITE_SUPABASE_URL: 'https://demo-proj.supabase.co/',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo_value',
      }),
    ).toEqual({
      url: 'https://demo-proj.supabase.co',
      publishableKey: 'sb_publishable_demo_value',
    });

    expect(
      readSupabaseRealtimeConfig({
        VITE_SUPABASE_URL: 'https://demo-proj.supabase.co/',
        VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY: 'sb_publishable_default_value',
      }),
    ).toEqual({
      url: 'https://demo-proj.supabase.co',
      publishableKey: 'sb_publishable_default_value',
    });

    expect(
      readSupabaseRealtimeConfig({
        VITE_SUPABASE_URL: 'https://demo-proj.supabase.co/',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_primary',
        VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY: 'sb_publishable_fallback',
      }),
    ).toEqual({
      url: 'https://demo-proj.supabase.co',
      publishableKey: 'sb_publishable_primary',
    });

    expect(
      readSupabaseRealtimeConfig({
        VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_local_value',
      }),
    ).toEqual({
      url: 'http://127.0.0.1:54321',
      publishableKey: 'sb_publishable_local_value',
    });

    expect(
      readSupabaseRealtimeConfig({
        VITE_SUPABASE_URL: 'http://insecure-remote.example.com',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'key',
      }),
    ).toBeNull();

    expect(
      readSupabaseRealtimeConfig({
        VITE_SUPABASE_URL: 'https://user:pass@demo-proj.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'key',
      }),
    ).toBeNull();

    expect(
      readSupabaseRealtimeConfig({
        VITE_SUPABASE_URL: 'https://your-project.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'your-supabase-publishable-key',
      }),
    ).toBeNull();

    expect(
      readSupabaseRealtimeConfig({
        VITE_SUPABASE_URL: 'https://demo-proj.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'your-supabase-publishable-key',
      }),
    ).toBeNull();
  });

  it('reads publishable environment variables from import.meta.env by default', () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://stubbed-proj.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY', 'sb_publishable_stubbed_default');

    expect(readSupabaseRealtimeConfig()).toEqual({
      url: 'https://stubbed-proj.supabase.co',
      publishableKey: 'sb_publishable_stubbed_default',
    });
  });
});

describe('createSupabaseRoomTransport', () => {
  it('wires Realtime broadcast, presence, and clean disconnect against Supabase channel', async () => {
    const handlersMap = new Map<string, (payload?: unknown) => void>();
    let subscribeCb: ((status: string) => void) | undefined;
    let presenceSnapshot: Record<string, unknown[]> = {};

    const fakeChannel = {
      on: vi.fn(
        (type: string, filter: { event?: string }, callback: (payload?: unknown) => void) => {
          handlersMap.set(`${type}:${filter.event ?? ''}`, callback);
          return fakeChannel;
        },
      ),
      subscribe: vi.fn((callback: (status: string) => void) => {
        subscribeCb = callback;
        return fakeChannel;
      }),
      presenceState: vi.fn(() => presenceSnapshot),
      track: vi.fn(async () => 'ok'),
      untrack: vi.fn(async () => 'ok'),
      send: vi.fn(async () => 'ok'),
    };

    const fakeSupabase = {
      channel: vi.fn(() => fakeChannel),
      removeChannel: vi.fn(async () => 'ok'),
    } as unknown as SupabaseClient;

    const transport = createSupabaseRoomTransport({
      readConfig: () => ({
        url: 'https://demo.supabase.co',
        publishableKey: 'sb_publishable_demo',
      }),
      clientFactory: () => fakeSupabase,
    });

    const onSubscribed = vi.fn();
    const onPresenceSync = vi.fn();
    const onMove = vi.fn();
    const onError = vi.fn();

    const connection = transport.connect({
      roomCode: 'K7M9P2',
      localParticipant: {
        clientId: 'client-1',
        rolePreference: 'host',
        joinedAt: 100,
        name: 'Kyle',
        color: '#0f766e',
      },
      handlers: {
        onSubscribed,
        onPresenceSync,
        onMove,
        onNewRound: vi.fn(),
        onProfileUpdate: vi.fn(),
        onSnapshot: vi.fn(),
        onSnapshotRequest: vi.fn(),
        onError,
      },
    });

    expect(fakeSupabase.channel).toHaveBeenCalledWith(
      'tic-tac-toe:room:K7M9P2',
      expect.objectContaining({
        config: expect.objectContaining({
          presence: { key: 'client-1', enabled: true },
        }),
      }),
    );

    subscribeCb?.('SUBSCRIBED');
    expect(onSubscribed).toHaveBeenCalledTimes(1);
    expect(fakeChannel.track).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: 'client-1', name: 'Kyle' }),
    );

    presenceSnapshot = {
      'client-1': [
        {
          clientId: 'client-1',
          rolePreference: 'host',
          joinedAt: 100,
          name: 'Kyle',
          color: '#0f766e',
        },
      ],
    };
    handlersMap.get('presence:sync')?.();
    expect(onPresenceSync).toHaveBeenCalledWith([
      expect.objectContaining({ clientId: 'client-1', name: 'Kyle' }),
    ]);

    handlersMap.get('broadcast:move')?.({
      payload: {
        clientId: 'client-2',
        roundSeq: 1,
        moveNumber: 1,
        cellIndex: 0,
        mark: 'X',
        playerName: 'Ana',
        playerColor: '#7c3aed',
        playedAt: '2026-11-18T12:00:00.000Z',
        matchId: 'm1',
      },
    });
    expect(onMove).toHaveBeenCalledWith(expect.objectContaining({ cellIndex: 0, mark: 'X' }));

    await connection.sendNewRound({ clientId: 'client-1', nextRoundSeq: 2, startingMark: 'O' });
    expect(fakeChannel.send).toHaveBeenCalledWith({
      type: 'broadcast',
      event: 'new_round',
      payload: { clientId: 'client-1', nextRoundSeq: 2, startingMark: 'O' },
    });

    await connection.disconnect();
    expect(fakeChannel.untrack).toHaveBeenCalledTimes(1);
    expect(fakeSupabase.removeChannel).toHaveBeenCalledWith(fakeChannel);
    expect(onError).not.toHaveBeenCalled();
  });

  it('logs channel error details in dev and notifies the room handler', () => {
    let subscribeCb: ((status: string, err?: Error) => void) | undefined;
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const fakeChannel = {
      on: vi.fn(() => fakeChannel),
      subscribe: vi.fn((callback: (status: string, err?: Error) => void) => {
        subscribeCb = callback;
        return fakeChannel;
      }),
      presenceState: vi.fn(() => ({})),
      track: vi.fn(async () => 'ok'),
      untrack: vi.fn(async () => 'ok'),
      send: vi.fn(async () => 'ok'),
    };

    const fakeSupabase = {
      channel: vi.fn(() => fakeChannel),
      removeChannel: vi.fn(async () => 'ok'),
    } as unknown as SupabaseClient;

    const onError = vi.fn();
    const transport = createSupabaseRoomTransport({
      readConfig: () => ({
        url: 'https://demo.supabase.co',
        publishableKey: 'sb_publishable_demo',
      }),
      clientFactory: () => fakeSupabase,
    });

    transport.connect({
      roomCode: 'K7M9P2',
      localParticipant: {
        clientId: 'client-1',
        rolePreference: 'host',
        joinedAt: 100,
        name: 'Kyle',
        color: '#0f766e',
      },
      handlers: {
        onSubscribed: vi.fn(),
        onPresenceSync: vi.fn(),
        onMove: vi.fn(),
        onNewRound: vi.fn(),
        onProfileUpdate: vi.fn(),
        onSnapshot: vi.fn(),
        onSnapshotRequest: vi.fn(),
        onError,
      },
    });

    const channelError = new Error('PrivateOnly');
    subscribeCb?.('CHANNEL_ERROR', channelError);
    subscribeCb?.('CLOSED');

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith('channel_error');
    expect(errorSpy).toHaveBeenCalledWith(
      '[tic-tac-toe] Supabase Realtime channel error:',
      channelError,
    );
  });

  it('redacts sensitive query parameters and tokens when logging dev channel errors', () => {
    let subscribeCb: ((status: string, err?: unknown) => void) | undefined;
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const fakeChannel = {
      on: vi.fn(() => fakeChannel),
      subscribe: vi.fn((callback: (status: string, err?: unknown) => void) => {
        subscribeCb = callback;
        return fakeChannel;
      }),
      presenceState: vi.fn(() => ({})),
      track: vi.fn(async () => 'ok'),
      untrack: vi.fn(async () => 'ok'),
      send: vi.fn(async () => 'ok'),
    };

    const fakeSupabase = {
      channel: vi.fn(() => fakeChannel),
      removeChannel: vi.fn(async () => 'ok'),
    } as unknown as SupabaseClient;

    const transport = createSupabaseRoomTransport({
      readConfig: () => ({
        url: 'https://demo.supabase.co',
        publishableKey: 'sb_publishable_demo',
      }),
      clientFactory: () => fakeSupabase,
    });

    transport.connect({
      roomCode: 'K7M9P2',
      localParticipant: {
        clientId: 'client-1',
        rolePreference: 'host',
        joinedAt: 100,
        name: 'Kyle',
        color: '#0f766e',
      },
      handlers: {
        onSubscribed: vi.fn(),
        onPresenceSync: vi.fn(),
        onMove: vi.fn(),
        onNewRound: vi.fn(),
        onProfileUpdate: vi.fn(),
        onSnapshot: vi.fn(),
        onSnapshotRequest: vi.fn(),
        onError: vi.fn(),
      },
    });

    subscribeCb?.(
      'CHANNEL_ERROR',
      new Error('Socket failed: wss://demo.supabase.co/realtime?apikey=secret_key_123&vsn=1.0.0'),
    );
    const circularPayload: Record<string, unknown> = {
      access_token: 'jwt_secret_456',
      reason: 'timeout',
      nested: {
        apiKey: 'nested_key_789',
        endpoint: 'wss://demo.supabase.co/realtime?access_token=nested_tok_000&vsn=1.0.0',
      },
    };
    circularPayload.self = circularPayload;
    subscribeCb?.('TIMED_OUT', circularPayload);

    expect(errorSpy).toHaveBeenNthCalledWith(
      1,
      '[tic-tac-toe] Supabase Realtime channel error:',
      'Error: Socket failed: wss://demo.supabase.co/realtime?apikey=REDACTED&vsn=1.0.0',
    );
    expect(errorSpy).toHaveBeenNthCalledWith(
      2,
      '[tic-tac-toe] Supabase Realtime subscription timed out:',
      {
        access_token: 'REDACTED',
        reason: 'timeout',
        nested: {
          apiKey: 'REDACTED',
          endpoint: 'wss://demo.supabase.co/realtime?access_token=REDACTED&vsn=1.0.0',
        },
        self: '[REDACTED]',
      },
    );
  });

  it('defers guest presence tracking until explicitly admitted and skips untrack if never tracked', async () => {
    let subscribeCb: ((status: string) => void) | undefined;

    const fakeChannel = {
      on: vi.fn(() => fakeChannel),
      subscribe: vi.fn((callback: (status: string) => void) => {
        subscribeCb = callback;
        return fakeChannel;
      }),
      presenceState: vi.fn(() => ({})),
      track: vi.fn(async () => 'ok'),
      untrack: vi.fn(async () => 'ok'),
      send: vi.fn(async () => 'ok'),
    };

    const fakeSupabase = {
      channel: vi.fn(() => fakeChannel),
      removeChannel: vi.fn(async () => 'ok'),
    } as unknown as SupabaseClient;

    const transport = createSupabaseRoomTransport({
      readConfig: () => ({
        url: 'https://demo.supabase.co',
        publishableKey: 'sb_publishable_demo',
      }),
      clientFactory: () => fakeSupabase,
    });

    const onSubscribed = vi.fn();
    const guestParticipant = {
      clientId: 'guest-1',
      rolePreference: 'guest' as const,
      joinedAt: 200,
      name: 'Ana',
      color: '#0891b2',
    };

    const connection = transport.connect({
      roomCode: 'FAKE99',
      localParticipant: guestParticipant,
      handlers: {
        onSubscribed,
        onPresenceSync: vi.fn(),
        onMove: vi.fn(),
        onNewRound: vi.fn(),
        onProfileUpdate: vi.fn(),
        onSnapshot: vi.fn(),
        onSnapshotRequest: vi.fn(),
        onError: vi.fn(),
      },
    });

    subscribeCb?.('SUBSCRIBED');
    expect(onSubscribed).toHaveBeenCalledTimes(1);
    expect(fakeChannel.track).not.toHaveBeenCalled();

    await connection.disconnect();
    expect(fakeChannel.untrack).not.toHaveBeenCalled();
    expect(fakeSupabase.removeChannel).toHaveBeenCalledWith(fakeChannel);
  });

  it('connects to the shared lobby channel, syncs rooms, and advertises/unadvertises cleanly', async () => {
    const handlersMap = new Map<string, () => void>();
    let subscribeCb: ((status: string) => void) | undefined;
    let presenceSnapshot: Record<string, unknown[]> = {};

    const fakeChannel = {
      on: vi.fn((type: string, filter: { event?: string }, callback: () => void) => {
        handlersMap.set(`${type}:${filter.event ?? ''}`, callback);
        return fakeChannel;
      }),
      subscribe: vi.fn((callback: (status: string) => void) => {
        subscribeCb = callback;
        return fakeChannel;
      }),
      presenceState: vi.fn(() => presenceSnapshot),
      track: vi.fn(async () => 'ok'),
      untrack: vi.fn(async () => 'ok'),
    };

    const fakeSupabase = {
      channel: vi.fn(() => fakeChannel),
      removeChannel: vi.fn(async () => 'ok'),
    } as unknown as SupabaseClient;

    const transport = createSupabaseRoomTransport({
      readConfig: () => ({
        url: 'https://demo.supabase.co',
        publishableKey: 'sb_publishable_demo',
      }),
      clientFactory: () => fakeSupabase,
    });

    const onRoomsSync = vi.fn();
    const onStatusChange = vi.fn();
    const lobby = transport.connectLobby?.({
      clientId: 'host-1',
      handlers: { onRoomsSync, onStatusChange },
    });
    expect(lobby).toBeDefined();
    expect(fakeSupabase.channel).toHaveBeenCalledWith(
      'tic-tac-toe:lobby',
      expect.objectContaining({
        config: { presence: { key: 'host-1', enabled: true } },
      }),
    );

    const advertised = {
      roomCode: 'K7M9P2',
      hostClientId: 'host-1',
      hostName: 'Kyle',
      hostColor: '#0f766e',
      createdAt: 100,
    };
    await lobby?.advertiseRoom(advertised);
    expect(fakeChannel.track).not.toHaveBeenCalled();

    presenceSnapshot = { 'host-1': [advertised] };
    subscribeCb?.('SUBSCRIBED');
    expect(onStatusChange).toHaveBeenLastCalledWith('connected');
    expect(fakeChannel.track).toHaveBeenCalledWith(advertised);
    expect(onRoomsSync).toHaveBeenCalledWith([advertised]);

    await lobby?.unadvertiseRoom();
    expect(fakeChannel.untrack).toHaveBeenCalledTimes(1);

    await lobby?.disconnect();
    expect(fakeSupabase.removeChannel).toHaveBeenCalledWith(fakeChannel);
  });

  it('waits for an in-flight removeChannel teardown before reopening the same topic', async () => {
    let resolveRemoveChannel: ((value: 'ok') => void) | undefined;
    const createdChannels: Array<Record<string, ReturnType<typeof vi.fn>>> = [];

    const makeChannel = () => {
      const channel: Record<string, ReturnType<typeof vi.fn>> = {
        on: vi.fn(() => channel),
        subscribe: vi.fn((callback: (status: string) => void) => {
          callback('SUBSCRIBED');
          return channel;
        }),
        presenceState: vi.fn(() => ({})),
        track: vi.fn(async () => 'ok'),
        untrack: vi.fn(async () => 'ok'),
        send: vi.fn(async () => 'ok'),
      };
      createdChannels.push(channel);
      return channel;
    };

    const fakeSupabase = {
      channel: vi.fn(() => makeChannel()),
      removeChannel: vi.fn(
        () =>
          new Promise<'ok'>((resolve) => {
            resolveRemoveChannel = resolve;
          }),
      ),
    } as unknown as SupabaseClient;

    const transport = createSupabaseRoomTransport({
      readConfig: () => ({
        url: 'https://demo.supabase.co',
        publishableKey: 'sb_publishable_demo',
      }),
      clientFactory: () => fakeSupabase,
    });

    const first = transport.connect({
      roomCode: 'K7M9P2',
      localParticipant: {
        clientId: 'client-1',
        rolePreference: 'host',
        joinedAt: 100,
        name: 'Kyle',
        color: '#0f766e',
      },
      handlers: {
        onSubscribed: vi.fn(),
        onPresenceSync: vi.fn(),
        onMove: vi.fn(),
        onNewRound: vi.fn(),
        onProfileUpdate: vi.fn(),
        onSnapshot: vi.fn(),
        onSnapshotRequest: vi.fn(),
        onError: vi.fn(),
      },
    });
    expect(fakeSupabase.channel).toHaveBeenCalledTimes(1);

    const disconnectPromise = first.disconnect();

    // Immediately re-opening the same room must wait for the previous removeChannel to finish.
    const second = transport.connect({
      roomCode: 'K7M9P2',
      localParticipant: {
        clientId: 'client-1',
        rolePreference: 'host',
        joinedAt: 200,
        name: 'Kyle',
        color: '#0f766e',
      },
      handlers: {
        onSubscribed: vi.fn(),
        onPresenceSync: vi.fn(),
        onMove: vi.fn(),
        onNewRound: vi.fn(),
        onProfileUpdate: vi.fn(),
        onSnapshot: vi.fn(),
        onSnapshotRequest: vi.fn(),
        onError: vi.fn(),
      },
    });
    expect(fakeSupabase.channel).toHaveBeenCalledTimes(1);

    await Promise.resolve();
    expect(fakeSupabase.removeChannel).toHaveBeenCalledWith(createdChannels[0]);
    expect(fakeSupabase.channel).toHaveBeenCalledTimes(1);

    resolveRemoveChannel?.('ok');
    await disconnectPromise;
    await Promise.resolve();

    expect(fakeSupabase.channel).toHaveBeenCalledTimes(2);
    expect(createdChannels).toHaveLength(2);

    const secondDisconnect = second.disconnect();
    await Promise.resolve();
    resolveRemoveChannel?.('ok');
    await secondDisconnect;
  });

  it('skips untrack after channel error and falls back to teardown if removeChannel times out', async () => {
    let subscribeCb: ((status: string, err?: Error) => void) | undefined;
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const fakeChannel = {
      on: vi.fn(() => fakeChannel),
      subscribe: vi.fn((callback: (status: string, err?: Error) => void) => {
        subscribeCb = callback;
        return fakeChannel;
      }),
      presenceState: vi.fn(() => ({})),
      track: vi.fn(async () => 'ok'),
      untrack: vi.fn(async () => 'ok'),
      send: vi.fn(async () => 'ok'),
      teardown: vi.fn(),
    };

    const fakeSupabase = {
      channel: vi.fn(() => fakeChannel),
      removeChannel: vi.fn(async () => 'timed out'),
    } as unknown as SupabaseClient;

    const transport = createSupabaseRoomTransport({
      readConfig: () => ({
        url: 'https://demo.supabase.co',
        publishableKey: 'sb_publishable_demo',
      }),
      clientFactory: () => fakeSupabase,
    });

    const connection = transport.connect({
      roomCode: 'K7M9P2',
      localParticipant: {
        clientId: 'client-1',
        rolePreference: 'host',
        joinedAt: 100,
        name: 'Kyle',
        color: '#0f766e',
      },
      handlers: {
        onSubscribed: vi.fn(),
        onPresenceSync: vi.fn(),
        onMove: vi.fn(),
        onNewRound: vi.fn(),
        onProfileUpdate: vi.fn(),
        onSnapshot: vi.fn(),
        onSnapshotRequest: vi.fn(),
        onError: vi.fn(),
      },
    });

    subscribeCb?.('SUBSCRIBED');
    subscribeCb?.('CHANNEL_ERROR', new Error('socket lost'));

    await connection.disconnect();
    expect(fakeChannel.untrack).not.toHaveBeenCalled();
    expect(fakeSupabase.removeChannel).toHaveBeenCalledWith(fakeChannel);
    expect(fakeChannel.teardown).toHaveBeenCalledTimes(1);
  });

  it('supports immediate removeChannel via disconnect({ skipUntrack: true }) without awaiting untrack', async () => {
    const channels: Array<Record<string, ReturnType<typeof vi.fn>>> = [];
    const makeChannel = () => {
      const channel: Record<string, ReturnType<typeof vi.fn>> = {
        on: vi.fn(() => channel),
        subscribe: vi.fn((callback: (status: string) => void) => {
          callback('SUBSCRIBED');
          return channel;
        }),
        presenceState: vi.fn(() => ({})),
        track: vi.fn(async () => 'ok'),
        untrack: vi.fn(async () => 'ok'),
        send: vi.fn(async () => 'ok'),
      };
      channels.push(channel);
      return channel;
    };

    const fakeSupabase = {
      channel: vi.fn(() => makeChannel()),
      removeChannel: vi.fn(async () => 'ok'),
    } as unknown as SupabaseClient;

    const transport = createSupabaseRoomTransport({
      readConfig: () => ({
        url: 'https://demo.supabase.co',
        publishableKey: 'sb_publishable_demo',
      }),
      clientFactory: () => fakeSupabase,
    });

    const room = transport.connect({
      roomCode: 'K7M9P2',
      localParticipant: {
        clientId: 'client-1',
        rolePreference: 'host',
        joinedAt: 100,
        name: 'Kyle',
        color: '#0f766e',
      },
      handlers: {
        onSubscribed: vi.fn(),
        onPresenceSync: vi.fn(),
        onMove: vi.fn(),
        onNewRound: vi.fn(),
        onProfileUpdate: vi.fn(),
        onSnapshot: vi.fn(),
        onSnapshotRequest: vi.fn(),
        onError: vi.fn(),
      },
    });
    const lobby = transport.connectLobby?.({
      clientId: 'client-1',
      handlers: {
        onRoomsSync: vi.fn(),
        onStatusChange: vi.fn(),
      },
    });

    const roomClose = room.disconnect({ skipUntrack: true });
    const lobbyClose = lobby?.disconnect({ skipUntrack: true });

    // removeChannel must be invoked synchronously on the same tick before awaiting.
    expect(fakeSupabase.removeChannel).toHaveBeenCalledTimes(2);
    expect(fakeSupabase.removeChannel).toHaveBeenCalledWith(channels[0]);
    expect(fakeSupabase.removeChannel).toHaveBeenCalledWith(channels[1]);
    expect(channels[0]?.untrack).not.toHaveBeenCalled();
    expect(channels[1]?.untrack).not.toHaveBeenCalled();

    // Repeat disconnect calls stay idempotent.
    await Promise.all([roomClose, lobbyClose, room.disconnect(), lobby?.disconnect()]);
    expect(fakeSupabase.removeChannel).toHaveBeenCalledTimes(2);
  });
});
