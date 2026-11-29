import type { SupabaseClient } from '@supabase/supabase-js';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSupabaseRoomTransport,
  type OnlineRoomHandlers,
  type OnlineRoomTransport,
} from '../api/supabase-realtime';
import {
  BOT_MOVE_DELAY_MS,
  ONLINE_HOST_RECONNECT_GRACE_MS,
  ONLINE_HOST_SNAPSHOT_TIMEOUT_MS,
  TIC_TAC_TOE_SESSION_STORAGE_KEY,
  TIC_TAC_TOE_STORAGE_KEY,
} from '../constants/game-config';
import type { OnlineParticipant, PlayerMark } from '../types/tic-tac-toe.types';
import { useTicTacToeGame } from './useTicTacToeGame';

const defaultNames = {
  player1Name: 'Player 1',
  player2Name: 'Player 2',
  botName: 'Bot',
};

function stubStartingMarkSequence(marks: readonly PlayerMark[]) {
  let cursor = 0;
  const originalGetRandomValues = globalThis.crypto.getRandomValues.bind(globalThis.crypto);
  return vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation((array) => {
    if (array instanceof Uint8Array && array.length === 1) {
      const nextMark = marks[Math.min(cursor, marks.length - 1)] ?? 'X';
      cursor += 1;
      array[0] = nextMark === 'X' ? 0 : 1;
      return array;
    }
    return originalGetRandomValues(array);
  });
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

interface ReconnectTransportControls {
  nextGuestMove?: 'drop' | 'timeout-before-delivery' | 'timeout-after-delivery';
  holdSnapshots?: boolean;
  guestConnections?: OnlineRoomHandlers[];
}

function createReconnectTransport(controls: ReconnectTransportControls = {}) {
  interface PeerEntry {
    clientId: string;
    participant: OnlineParticipant;
    tracked: boolean;
    handlers: OnlineRoomHandlers;
  }

  const rooms = new Map<string, Map<string, PeerEntry>>();
  const getTracked = (roomCode: string) =>
    [...(rooms.get(roomCode)?.values() ?? [])]
      .filter((entry) => entry.tracked)
      .map((entry) => entry.participant);
  const broadcastPresence = (roomCode: string) => {
    const room = rooms.get(roomCode);
    if (!room) return;
    const participants = getTracked(roomCode);
    for (const entry of room.values()) {
      entry.handlers.onPresenceSync(participants);
    }
  };

  const transport: OnlineRoomTransport = {
    isConfigured: () => true,
    connect: ({ roomCode, localParticipant, handlers }) => {
      if (localParticipant.rolePreference === 'guest') {
        controls.guestConnections?.push(handlers);
      }
      let room = rooms.get(roomCode);
      if (!room) {
        room = new Map();
        rooms.set(roomCode, room);
      }
      const entry: PeerEntry = {
        clientId: localParticipant.clientId,
        participant: localParticipant,
        tracked: localParticipant.rolePreference === 'host',
        handlers,
      };
      room.set(localParticipant.clientId, entry);
      queueMicrotask(() => {
        if (rooms.get(roomCode)?.has(localParticipant.clientId)) {
          handlers.onSubscribed();
          if (entry.tracked) {
            broadcastPresence(roomCode);
          } else {
            handlers.onPresenceSync(getTracked(roomCode));
          }
        }
      });

      const forward = (callback: (target: PeerEntry) => void) => {
        const peers = rooms.get(roomCode);
        if (!peers) return;
        for (const target of peers.values()) {
          if (target.clientId !== localParticipant.clientId) {
            callback(target);
          }
        }
      };

      return {
        trackPresence: async (participant) => {
          entry.participant = participant;
          entry.tracked = true;
          broadcastPresence(roomCode);
        },
        sendMove: async (move) => {
          const failure =
            localParticipant.rolePreference === 'guest' ? controls.nextGuestMove : undefined;
          if (!failure || failure === 'timeout-after-delivery') {
            forward((target) => target.handlers.onMove(move));
          }
          if (failure) {
            delete controls.nextGuestMove;
            if (failure !== 'drop') handlers.onError('timed_out');
          }
        },
        sendNewRound: async (msg) => forward((target) => target.handlers.onNewRound(msg)),
        sendProfileUpdate: async (profile) =>
          forward((target) => target.handlers.onProfileUpdate(profile)),
        sendSnapshot: async (snapshot) => {
          if (!controls.holdSnapshots) forward((target) => target.handlers.onSnapshot(snapshot));
        },
        sendSnapshotRequest: async (request) =>
          forward((target) => target.handlers.onSnapshotRequest(request)),
        disconnect: async () => {
          const current = rooms.get(roomCode);
          if (current?.get(localParticipant.clientId) !== entry) return;
          const wasTracked = entry.tracked;
          current.delete(localParticipant.clientId);
          if (current.size === 0) {
            rooms.delete(roomCode);
          } else if (wasTracked) {
            broadcastPresence(roomCode);
          }
        },
      };
    },
  };

  return transport;
}

async function connectTwoPlayers(transport: OnlineRoomTransport) {
  stubStartingMarkSequence(['X']);
  const host = renderHook(() => useTicTacToeGame(defaultNames, { transport }));
  const guest = renderHook(() => useTicTacToeGame(defaultNames, { transport }));
  let roomCode: string | null = null;
  await act(async () => {
    roomCode = host.result.current.createOnlineRoom();
  });
  await act(async () => {
    guest.result.current.joinOnlineRoom(roomCode ?? '');
  });
  expect(host.result.current.online.status).toBe('connected');
  expect(guest.result.current.online.status).toBe('connected');
  return { host, guest, roomCode };
}

describe('useTicTacToeGame', () => {
  it('restores single-player preference when no invite is active and ignores unsupported multiplayer mode', () => {
    window.localStorage.setItem(
      TIC_TAC_TOE_STORAGE_KEY,
      JSON.stringify({ mode: 'single', difficulty: 'hard', soundEnabled: false }),
    );

    const { result } = renderHook(() => useTicTacToeGame(defaultNames));

    expect(result.current.mode).toBe('single');
    expect(result.current.difficulty).toBe('hard');
    expect(result.current.isBotTurn).toBe(false);
    expect(result.current.canUndo).toBe(false);
    expect(result.current.soundEnabled).toBe(false);

    act(() => {
      result.current.setMode('multiplayer');
    });
    expect(result.current.mode).toBe('single');

    act(() => {
      result.current.setMode('online');
    });
    expect(result.current.mode).toBe('online');
  });

  it('plays solo rounds against the bot AI, supports undo and difficulty changes, and records history', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useTicTacToeGame(defaultNames));

    act(() => {
      result.current.setMode('single');
      result.current.setDifficulty('easy');
    });

    expect(result.current.mode).toBe('single');
    expect(result.current.difficulty).toBe('easy');

    act(() => {
      result.current.selectTile(0);
    });

    expect(result.current.board[0]).toBe('X');
    expect(result.current.isBotTurn).toBe(true);
    expect(result.current.canUndo).toBe(true);

    // Clicking while bot is thinking is ignored.
    act(() => {
      result.current.selectTile(1);
    });
    expect(result.current.board[1]).toBeNull();

    act(() => {
      vi.advanceTimersByTime(BOT_MOVE_DELAY_MS);
    });

    expect(result.current.isBotTurn).toBe(false);
    expect(result.current.moveLog).toHaveLength(2);
    expect(result.current.moveLog[1]?.mark).toBe('O');

    // Undo in single-player reverts both the bot reply and player's last move.
    act(() => {
      result.current.undoMove();
    });
    expect(result.current.moveLog).toHaveLength(0);
    expect(result.current.board.every((cell) => cell === null)).toBe(true);

    // Changing difficulty resets the active board.
    act(() => {
      result.current.selectTile(4);
    });
    expect(result.current.moveLog).toHaveLength(1);
    act(() => {
      result.current.setDifficulty('hard');
    });
    expect(result.current.difficulty).toBe('hard');
    expect(result.current.moveLog).toHaveLength(0);
    expect(result.current.isBotTurn).toBe(false);
  });

  it('stages invitation room codes without auto-connecting until joinOnlineRoom is called', () => {
    const connect = vi.fn(() => {
      throw new Error('Should not connect before joining');
    });
    const transport: OnlineRoomTransport = {
      isConfigured: () => true,
      connect,
    };

    const { result, rerender } = renderHook(
      ({ initialRoomCode }: { initialRoomCode?: string | null }) =>
        useTicTacToeGame(defaultNames, { initialRoomCode, transport }),
      { initialProps: { initialRoomCode: 'k7m9p2' as string | null } },
    );

    expect(result.current.mode).toBe('online');
    expect(result.current.online.invitedRoomCode).toBe('K7M9P2');
    expect(result.current.online.roomCode).toBeNull();
    expect(result.current.online.status).toBe('idle');
    expect(connect).not.toHaveBeenCalled();

    rerender({ initialRoomCode: 'b8n4q3' });
    expect(result.current.online.invitedRoomCode).toBe('B8N4Q3');
    expect(result.current.online.roomCode).toBeNull();
    expect(connect).not.toHaveBeenCalled();

    rerender({ initialRoomCode: null });
    expect(result.current.online.invitedRoomCode).toBeNull();
  });

  it('connects two online players via room code, syncs names/colors/moves/wins, and enforces room limits', async () => {
    stubStartingMarkSequence(['X', 'O']);

    interface PeerEntry {
      clientId: string;
      roomCode: string;
      participant: OnlineParticipant;
      tracked: boolean;
      handlers: OnlineRoomHandlers;
    }

    const rooms = new Map<string, Map<string, PeerEntry>>();
    const getTrackedParticipants = (roomCode: string): OnlineParticipant[] => {
      const room = rooms.get(roomCode);
      if (!room) return [];
      return [...room.values()].filter((entry) => entry.tracked).map((entry) => entry.participant);
    };
    const broadcastPresence = (roomCode: string) => {
      const room = rooms.get(roomCode);
      if (!room) return;
      const participants = getTrackedParticipants(roomCode);
      for (const entry of room.values()) {
        entry.handlers.onPresenceSync(participants);
      }
    };

    const transport: OnlineRoomTransport = {
      isConfigured: () => true,
      connect: ({ roomCode, localParticipant, handlers }) => {
        let room = rooms.get(roomCode);
        if (!room) {
          room = new Map();
          rooms.set(roomCode, room);
        }
        const entry: PeerEntry = {
          clientId: localParticipant.clientId,
          roomCode,
          participant: localParticipant,
          tracked: localParticipant.rolePreference === 'host',
          handlers,
        };
        room.set(localParticipant.clientId, entry);
        queueMicrotask(() => {
          if (rooms.get(roomCode)?.has(localParticipant.clientId)) {
            handlers.onSubscribed();
            if (entry.tracked) {
              broadcastPresence(roomCode);
            } else {
              handlers.onPresenceSync(getTrackedParticipants(roomCode));
            }
          }
        });

        const forward = (callback: (target: PeerEntry) => void) => {
          const peers = rooms.get(roomCode);
          if (!peers) return;
          for (const target of peers.values()) {
            if (target.clientId !== localParticipant.clientId) {
              callback(target);
            }
          }
        };

        return {
          trackPresence: async (participant) => {
            entry.participant = participant;
            entry.tracked = true;
            broadcastPresence(roomCode);
          },
          sendMove: async (move) => forward((target) => target.handlers.onMove(move)),
          sendNewRound: async (msg) => forward((target) => target.handlers.onNewRound(msg)),
          sendProfileUpdate: async (profile) =>
            forward((target) => target.handlers.onProfileUpdate(profile)),
          sendSnapshot: async (snapshot) =>
            forward((target) => target.handlers.onSnapshot(snapshot)),
          sendSnapshotRequest: async (request) =>
            forward((target) => target.handlers.onSnapshotRequest(request)),
          disconnect: async () => {
            const current = rooms.get(roomCode);
            if (!current) return;
            const wasTracked = entry.tracked;
            current.delete(localParticipant.clientId);
            if (current.size === 0) {
              rooms.delete(roomCode);
            } else if (wasTracked) {
              broadcastPresence(roomCode);
            }
          },
        };
      },
    };

    const hostHook = renderHook(() => useTicTacToeGame(defaultNames, { transport }));
    const guestHook = renderHook(() => useTicTacToeGame(defaultNames, { transport }));

    act(() => {
      hostHook.result.current.setMode('online');
      hostHook.result.current.setPlayerName('player1', 'Kyle');
      hostHook.result.current.setPlayerColor('player1', '#7c3aed');
      guestHook.result.current.setMode('online');
      guestHook.result.current.setPlayerName('player1', 'Ana');
      guestHook.result.current.setPlayerColor('player1', '#0891b2');
    });

    let createdCode: string | null = null;
    await act(async () => {
      createdCode = hostHook.result.current.createOnlineRoom();
      await Promise.resolve();
    });
    expect(createdCode).toMatch(/^[A-Z0-9]{6}$/);
    expect(hostHook.result.current.online.status).toBe('waiting');
    expect(hostHook.result.current.online.localSeat).toBe('player1');

    // Invalid room code is rejected
    act(() => {
      expect(guestHook.result.current.joinOnlineRoom('bad')).toBe(false);
    });
    expect(guestHook.result.current.online.errorCode).toBe('invalid_room_code');

    await act(async () => {
      expect(guestHook.result.current.joinOnlineRoom(createdCode ?? '')).toBe(true);
      await Promise.resolve();
    });

    expect(hostHook.result.current.online.status).toBe('connected');
    expect(guestHook.result.current.online.status).toBe('connected');
    expect(guestHook.result.current.online.localSeat).toBe('player2');
    expect(hostHook.result.current.player2DisplayName).toBe('Ana');
    expect(hostHook.result.current.player2Config.color).toBe('#0891b2');
    expect(guestHook.result.current.player1DisplayName).toBe('Kyle');
    expect(guestHook.result.current.player1Config.color).toBe('#7c3aed');

    // Third peer should be rejected as room_full
    const spectatorHook = renderHook(() => useTicTacToeGame(defaultNames, { transport }));
    await act(async () => {
      spectatorHook.result.current.setMode('online');
      spectatorHook.result.current.joinOnlineRoom(createdCode ?? '');
      await Promise.resolve();
    });
    expect(spectatorHook.result.current.online.errorCode).toBe('room_full');

    // Guest cannot act during X's turn
    act(() => {
      guestHook.result.current.selectTile(0);
    });
    expect(guestHook.result.current.moveLog).toHaveLength(0);

    // Alternating online moves to Kyle (X) winning row [0, 1, 2]
    await act(async () => {
      hostHook.result.current.selectTile(0);
    });
    expect(guestHook.result.current.board[0]).toBe('X');
    expect(guestHook.result.current.moveLog).toHaveLength(1);

    await act(async () => {
      guestHook.result.current.selectTile(3);
    });
    await act(async () => {
      hostHook.result.current.selectTile(1);
    });
    await act(async () => {
      guestHook.result.current.selectTile(4);
    });
    await act(async () => {
      hostHook.result.current.selectTile(2);
    });

    expect(hostHook.result.current.status).toBe('won');
    expect(guestHook.result.current.status).toBe('won');
    expect(hostHook.result.current.matchHistory[0]).toMatchObject({
      mode: 'online',
      winnerName: 'Kyle',
      winnerMark: 'X',
      totalMoves: 5,
    });
    expect(guestHook.result.current.matchHistory[0]).toMatchObject({
      mode: 'online',
      winnerName: 'Kyle',
      winnerMark: 'X',
      totalMoves: 5,
    });

    // Undo stays disabled in online mode; Play again syncs across both players with a fresh random starter
    expect(hostHook.result.current.canUndo).toBe(false);
    await act(async () => {
      guestHook.result.current.startNewRound();
    });
    expect(hostHook.result.current.board.every((cell) => cell === null)).toBe(true);
    expect(hostHook.result.current.online.roundSeq).toBe(2);
    expect(guestHook.result.current.online.roundSeq).toBe(2);
    expect(hostHook.result.current.currentTurn).toBe('O');
    expect(guestHook.result.current.currentTurn).toBe('O');
    expect(hostHook.result.current.online.startingMark).toBe('O');
    expect(guestHook.result.current.online.startingMark).toBe('O');

    // Scoreboard and game history stay in this room only (never persisted to storage)
    const persisted = JSON.parse(window.localStorage.getItem(TIC_TAC_TOE_STORAGE_KEY) ?? '{}');
    expect(persisted.matchHistory).toEqual([]);

    // Leaving the room resets connection, scoreboard, and room match history cleanly
    await act(async () => {
      guestHook.result.current.leaveOnlineRoom();
    });
    expect(hostHook.result.current.online.status).toBe('waiting');
    expect(guestHook.result.current.matchHistory).toEqual([]);
    expect(guestHook.result.current.scoreboard.totalMatches).toBe(0);
  });

  it('randomly assigns the joining player to take the first turn when the coin flip picks O', async () => {
    stubStartingMarkSequence(['O', 'X']);

    interface PeerEntry {
      clientId: string;
      roomCode: string;
      participant: OnlineParticipant;
      tracked: boolean;
      handlers: OnlineRoomHandlers;
    }

    const rooms = new Map<string, Map<string, PeerEntry>>();
    const getTrackedParticipants = (roomCode: string): OnlineParticipant[] => {
      const room = rooms.get(roomCode);
      if (!room) return [];
      return [...room.values()].filter((entry) => entry.tracked).map((entry) => entry.participant);
    };
    const broadcastPresence = (roomCode: string) => {
      const room = rooms.get(roomCode);
      if (!room) return;
      const participants = getTrackedParticipants(roomCode);
      for (const entry of room.values()) {
        entry.handlers.onPresenceSync(participants);
      }
    };

    const transport: OnlineRoomTransport = {
      isConfigured: () => true,
      connect: ({ roomCode, localParticipant, handlers }) => {
        let room = rooms.get(roomCode);
        if (!room) {
          room = new Map();
          rooms.set(roomCode, room);
        }
        const entry: PeerEntry = {
          clientId: localParticipant.clientId,
          roomCode,
          participant: localParticipant,
          tracked: localParticipant.rolePreference === 'host',
          handlers,
        };
        room.set(localParticipant.clientId, entry);
        queueMicrotask(() => {
          if (rooms.get(roomCode)?.has(localParticipant.clientId)) {
            handlers.onSubscribed();
            if (entry.tracked) {
              broadcastPresence(roomCode);
            } else {
              handlers.onPresenceSync(getTrackedParticipants(roomCode));
            }
          }
        });

        const forward = (callback: (target: PeerEntry) => void) => {
          const peers = rooms.get(roomCode);
          if (!peers) return;
          for (const target of peers.values()) {
            if (target.clientId !== localParticipant.clientId) {
              callback(target);
            }
          }
        };

        return {
          trackPresence: async (participant) => {
            entry.participant = participant;
            entry.tracked = true;
            broadcastPresence(roomCode);
          },
          sendMove: async (move) => forward((target) => target.handlers.onMove(move)),
          sendNewRound: async (msg) => forward((target) => target.handlers.onNewRound(msg)),
          sendProfileUpdate: async (profile) =>
            forward((target) => target.handlers.onProfileUpdate(profile)),
          sendSnapshot: async (snapshot) =>
            forward((target) => target.handlers.onSnapshot(snapshot)),
          sendSnapshotRequest: async (request) =>
            forward((target) => target.handlers.onSnapshotRequest(request)),
          disconnect: async () => {
            const current = rooms.get(roomCode);
            if (!current) return;
            const wasTracked = entry.tracked;
            current.delete(localParticipant.clientId);
            if (current.size === 0) {
              rooms.delete(roomCode);
            } else if (wasTracked) {
              broadcastPresence(roomCode);
            }
          },
        };
      },
    };

    const hostHook = renderHook(() => useTicTacToeGame(defaultNames, { transport }));
    const guestHook = renderHook(() => useTicTacToeGame(defaultNames, { transport }));

    act(() => {
      hostHook.result.current.setPlayerName('player1', 'Kyle');
      guestHook.result.current.setPlayerName('player1', 'Ana');
    });

    let createdCode: string | null = null;
    await act(async () => {
      createdCode = hostHook.result.current.createOnlineRoom();
      await Promise.resolve();
    });

    await act(async () => {
      guestHook.result.current.joinOnlineRoom(createdCode ?? '');
      await Promise.resolve();
    });

    expect(hostHook.result.current.online.startingMark).toBe('O');
    expect(guestHook.result.current.online.startingMark).toBe('O');
    expect(hostHook.result.current.currentTurn).toBe('O');
    expect(guestHook.result.current.currentTurn).toBe('O');
    expect(hostHook.result.current.isOnlineWaitingForTurn).toBe(true);
    expect(guestHook.result.current.isOnlineWaitingForTurn).toBe(false);

    // Room creator (host / X) cannot move first when O won the random draw
    act(() => {
      hostHook.result.current.selectTile(0);
    });
    expect(hostHook.result.current.moveLog).toHaveLength(0);

    // Guest (O) opens and wins row [0, 1, 2]
    await act(async () => {
      guestHook.result.current.selectTile(0);
    });
    expect(hostHook.result.current.board[0]).toBe('O');
    expect(hostHook.result.current.currentTurn).toBe('X');

    await act(async () => {
      hostHook.result.current.selectTile(3);
    });
    await act(async () => {
      guestHook.result.current.selectTile(1);
    });
    await act(async () => {
      hostHook.result.current.selectTile(4);
    });
    await act(async () => {
      guestHook.result.current.selectTile(2);
    });

    expect(hostHook.result.current.status).toBe('won');
    expect(guestHook.result.current.status).toBe('won');
    expect(hostHook.result.current.matchHistory[0]).toMatchObject({
      mode: 'online',
      winnerRole: 'player2',
      winnerName: 'Ana',
      winnerMark: 'O',
      totalMoves: 5,
    });
    expect(hostHook.result.current.scoreboard.player2Wins).toBe(1);
    expect(guestHook.result.current.scoreboard.player2Wins).toBe(1);

    // Next round picks a fresh random starting mark ('X') and syncs across both players
    await act(async () => {
      hostHook.result.current.startNewRound();
    });
    expect(hostHook.result.current.currentTurn).toBe('X');
    expect(guestHook.result.current.currentTurn).toBe('X');
  });

  it('reports missing_config safely when Supabase env vars are absent', () => {
    const unconfiguredTransport: OnlineRoomTransport = {
      isConfigured: () => false,
      connect: () => {
        throw new Error('Should not connect when unconfigured');
      },
    };
    const { result } = renderHook(() =>
      useTicTacToeGame(defaultNames, { transport: unconfiguredTransport }),
    );

    act(() => {
      result.current.setMode('online');
    });
    expect(result.current.isOnlineConfigured).toBe(false);
    act(() => {
      expect(result.current.createOnlineRoom()).toBeNull();
    });
    expect(result.current.online.errorCode).toBe('missing_config');
  });

  it('avoids presence track echo loops across empty/synced presence updates and throttles rapid profile edits', () => {
    vi.useFakeTimers();

    const trackPresence = vi.fn(async () => undefined);
    const sendProfileUpdate = vi.fn(async () => undefined);
    const captured: {
      entry: { participant: OnlineParticipant; handlers: OnlineRoomHandlers } | null;
    } = { entry: null };

    const transport: OnlineRoomTransport = {
      isConfigured: () => true,
      connect: ({ localParticipant, handlers }) => {
        captured.entry = { participant: localParticipant, handlers };
        return {
          trackPresence,
          sendMove: async () => undefined,
          sendNewRound: async () => undefined,
          sendProfileUpdate,
          sendSnapshot: async () => undefined,
          sendSnapshotRequest: async () => undefined,
          disconnect: async () => undefined,
        };
      },
    };

    const { result } = renderHook(() => useTicTacToeGame(defaultNames, { transport }));

    act(() => {
      result.current.setMode('online');
      result.current.createOnlineRoom();
    });

    if (!captured.entry) {
      throw new Error('Expected transport.connect to be called');
    }
    const { participant: initialParticipant, handlers: activeHandlers } = captured.entry;

    // Simulate Supabase sequence: subscribed -> empty presence_state -> presence_diff echoes
    act(() => {
      activeHandlers.onSubscribed();
      activeHandlers.onPresenceSync([]);
      activeHandlers.onPresenceSync([initialParticipant]);
      activeHandlers.onPresenceSync([
        { ...initialParticipant, joinedAt: initialParticipant.joinedAt - 10 },
      ]);
    });

    expect(trackPresence).not.toHaveBeenCalled();
    expect(sendProfileUpdate).not.toHaveBeenCalled();
    expect(result.current.online.localSeat).toBe('player1');

    // Rapid profile edits broadcast immediately while coalescing Presence updates
    act(() => {
      result.current.setPlayerName('player1', 'K');
    });
    expect(trackPresence).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.setPlayerName('player1', 'Ky');
    });
    act(() => {
      result.current.setPlayerName('player1', 'Kyle');
    });
    expect(trackPresence).toHaveBeenCalledTimes(1);
    expect(sendProfileUpdate).toHaveBeenCalledTimes(3);

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(trackPresence).toHaveBeenCalledTimes(2);
    expect(trackPresence).toHaveBeenLastCalledWith(
      expect.objectContaining({
        name: 'Kyle',
        joinedAt: initialParticipant.joinedAt,
      }),
    );
  });

  it('rejects joining an uncreated room without tracking presence and disconnects guest after reconnect grace expires', async () => {
    vi.useFakeTimers();

    interface PeerEntry {
      clientId: string;
      participant: OnlineParticipant;
      tracked: boolean;
      handlers: OnlineRoomHandlers;
    }

    const rooms = new Map<string, Map<string, PeerEntry>>();
    const trackSpy = vi.fn();
    const getTracked = (roomCode: string) =>
      [...(rooms.get(roomCode)?.values() ?? [])]
        .filter((entry) => entry.tracked)
        .map((entry) => entry.participant);
    const broadcastPresence = (roomCode: string) => {
      const room = rooms.get(roomCode);
      if (!room) return;
      const participants = getTracked(roomCode);
      for (const entry of room.values()) {
        entry.handlers.onPresenceSync(participants);
      }
    };

    const transport: OnlineRoomTransport = {
      isConfigured: () => true,
      connect: ({ roomCode, localParticipant, handlers }) => {
        let room = rooms.get(roomCode);
        if (!room) {
          room = new Map();
          rooms.set(roomCode, room);
        }
        const entry: PeerEntry = {
          clientId: localParticipant.clientId,
          participant: localParticipant,
          tracked: localParticipant.rolePreference === 'host',
          handlers,
        };
        room.set(localParticipant.clientId, entry);
        queueMicrotask(() => {
          if (rooms.get(roomCode)?.has(localParticipant.clientId)) {
            handlers.onSubscribed();
            if (entry.tracked) {
              broadcastPresence(roomCode);
            } else {
              handlers.onPresenceSync(getTracked(roomCode));
            }
          }
        });

        return {
          trackPresence: async (participant) => {
            trackSpy(participant);
            entry.participant = participant;
            entry.tracked = true;
            broadcastPresence(roomCode);
          },
          sendMove: async () => undefined,
          sendNewRound: async () => undefined,
          sendProfileUpdate: async () => undefined,
          sendSnapshot: async () => undefined,
          sendSnapshotRequest: async () => undefined,
          disconnect: async () => {
            const current = rooms.get(roomCode);
            if (!current) return;
            const wasTracked = entry.tracked;
            current.delete(localParticipant.clientId);
            if (current.size === 0) {
              rooms.delete(roomCode);
            } else if (wasTracked) {
              broadcastPresence(roomCode);
            }
          },
        };
      },
    };

    // Trying to join a room nobody created must fail with room_not_found without tracking presence.
    const guestHook = renderHook(() => useTicTacToeGame(defaultNames, { transport }));
    await act(async () => {
      expect(guestHook.result.current.joinOnlineRoom('FAKE99')).toBe(true);
      await Promise.resolve();
    });
    expect(guestHook.result.current.online.status).toBe('error');
    expect(guestHook.result.current.online.errorCode).toBe('room_not_found');
    expect(guestHook.result.current.online.localSeat).toBeNull();
    expect(trackSpy).not.toHaveBeenCalled();

    // Once a host creates a room, guest can join; if host leaves, guest waits for the grace window then disconnects.
    const hostHook = renderHook(() => useTicTacToeGame(defaultNames, { transport }));
    let createdCode: string | null = null;
    await act(async () => {
      createdCode = hostHook.result.current.createOnlineRoom();
      await Promise.resolve();
    });

    await act(async () => {
      guestHook.result.current.joinOnlineRoom(createdCode ?? '');
      await Promise.resolve();
    });
    expect(guestHook.result.current.online.status).toBe('connected');
    expect(guestHook.result.current.online.localSeat).toBe('player2');

    await act(async () => {
      hostHook.result.current.leaveOnlineRoom();
      await Promise.resolve();
    });
    expect(guestHook.result.current.online.status).toBe('waiting');
    expect(guestHook.result.current.online.errorCode).toBeNull();

    await act(async () => {
      vi.advanceTimersByTime(ONLINE_HOST_RECONNECT_GRACE_MS);
      await Promise.resolve();
    });
    expect(guestHook.result.current.online.status).toBe('error');
    expect(guestHook.result.current.online.errorCode).toBe('disconnected');
  });

  it('reconciles a dropped guest move and lets the guest choose again after reconnecting', async () => {
    const controls: ReconnectTransportControls = {};
    const { host, guest } = await connectTwoPlayers(createReconnectTransport(controls));
    await act(async () => host.result.current.selectTile(0));
    controls.nextGuestMove = 'timeout-before-delivery';
    await act(async () => guest.result.current.selectTile(1));
    expect(guest.result.current.online.errorCode).toBe('timed_out');
    expect(guest.result.current.board[1]).toBe('O');

    await act(async () => {
      expect(guest.result.current.reconnectOnlineRoom()).toBe(true);
    });
    expect(guest.result.current.online.status).toBe('connected');
    expect(guest.result.current.board).toEqual(host.result.current.board);
    expect(guest.result.current.moveLog).toEqual(host.result.current.moveLog);
    expect(guest.result.current.lastMove?.index).toBe(0);
    expect(guest.result.current.currentTurn).toBe('O');
    expect(guest.result.current.currentTurn).toBe(host.result.current.currentTurn);

    await act(async () => guest.result.current.selectTile(2));
    expect(host.result.current.board[2]).toBe('O');
    expect(guest.result.current.board).toEqual(host.result.current.board);
  });

  it.each(['delivered', 'dropped', 'dropped before reload'] as const)(
    'reconciles the result of a winning guest move that was %s',
    async (delivery) => {
      const controls: ReconnectTransportControls = {};
      const transport = createReconnectTransport(controls);
      const { host, guest, roomCode } = await connectTwoPlayers(transport);
      for (const [player, cell] of [
        [host, 0],
        [guest, 3],
        [host, 1],
        [guest, 4],
        [host, 8],
      ] as const) {
        await act(async () => player.result.current.selectTile(cell));
      }
      controls.nextGuestMove =
        delivery === 'delivered'
          ? 'timeout-after-delivery'
          : delivery === 'dropped'
            ? 'timeout-before-delivery'
            : 'drop';
      await act(async () => guest.result.current.selectTile(5));
      expect(guest.result.current.scoreboard.player2Wins).toBe(1);

      let recoveredGuest = guest;
      if (delivery === 'dropped before reload') {
        const saved = window.sessionStorage.getItem(TIC_TAC_TOE_SESSION_STORAGE_KEY);
        expect(saved).toContain('pendingGuestResult');
        guest.unmount();
        window.sessionStorage.setItem(TIC_TAC_TOE_SESSION_STORAGE_KEY, saved ?? '');
        recoveredGuest = renderHook(() =>
          useTicTacToeGame(defaultNames, { transport, initialRoomCode: roomCode }),
        );
        await act(async () => {});
      } else {
        expect(guest.result.current.online.errorCode).toBe('timed_out');
        await act(async () => {
          guest.result.current.reconnectOnlineRoom();
        });
      }

      expect(recoveredGuest.result.current.online.status).toBe('connected');
      expect(recoveredGuest.result.current.board).toEqual(host.result.current.board);
      expect(recoveredGuest.result.current.matchHistory).toEqual(host.result.current.matchHistory);
      expect(recoveredGuest.result.current.scoreboard.player2Wins).toBe(
        delivery === 'delivered' ? 1 : 0,
      );
      expect(window.sessionStorage.getItem(TIC_TAC_TOE_SESSION_STORAGE_KEY)).not.toContain(
        'pendingGuestResult',
      );
    },
  );

  it('waits for a current host snapshot, then offers retry if recovery times out', async () => {
    vi.useFakeTimers();
    const guestConnections: OnlineRoomHandlers[] = [];
    const controls = { holdSnapshots: false, guestConnections };
    const { host, guest } = await connectTwoPlayers(createReconnectTransport(controls));
    const firstConnection = guestConnections[0];
    controls.holdSnapshots = true;
    await act(async () => {
      guest.result.current.reconnectOnlineRoom();
    });
    expect(guest.result.current.online.status).toBe('connecting');
    expect(guest.result.current.canStartNewRound).toBe(false);
    const snapshot = {
      clientId: host.result.current.online.localClientId,
      roundSeq: host.result.current.online.roundSeq,
      startingMark: host.result.current.online.startingMark,
      board: host.result.current.board,
      moveLog: host.result.current.moveLog,
    };
    act(() => {
      firstConnection.onSnapshot(snapshot);
      guestConnections[1].onSnapshot({ ...snapshot, clientId: 'another-participant' });
      vi.advanceTimersByTime(ONLINE_HOST_SNAPSHOT_TIMEOUT_MS - 1);
    });
    expect(guest.result.current.online.status).toBe('connecting');
    act(() => vi.advanceTimersByTime(1));
    expect(guest.result.current.online.errorCode).toBe('timed_out');

    controls.holdSnapshots = false;
    await act(async () => {
      guest.result.current.reconnectOnlineRoom();
    });
    expect(guest.result.current.online.status).toBe('connected');
  });

  it('persists active room state in sessionStorage so host and guest reloads reconnect without losing progress', async () => {
    vi.useFakeTimers();
    stubStartingMarkSequence(['X', 'O']);

    const transport = createReconnectTransport();

    // Host creates a room and reloads while waiting for an opponent.
    let hostHook = renderHook(() => useTicTacToeGame(defaultNames, { transport }));
    act(() => {
      hostHook.result.current.setPlayerName('player1', 'Kyle');
    });

    let createdCode: string | null = null;
    await act(async () => {
      createdCode = hostHook.result.current.createOnlineRoom();
      await Promise.resolve();
    });
    const hostClientId = hostHook.result.current.online.localClientId;
    expect(window.sessionStorage.getItem(TIC_TAC_TOE_SESSION_STORAGE_KEY)).toBeTruthy();

    hostHook.unmount();
    hostHook = renderHook(() =>
      useTicTacToeGame(defaultNames, { initialRoomCode: createdCode, transport }),
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(hostHook.result.current.online.roomCode).toBe(createdCode);
    expect(hostHook.result.current.online.status).toBe('waiting');
    expect(hostHook.result.current.online.localSeat).toBe('player1');
    expect(hostHook.result.current.online.localClientId).toBe(hostClientId);

    // Guest joins, both play a move, and guest reloads its tab.
    let guestHook = renderHook(() =>
      useTicTacToeGame(defaultNames, { initialRoomCode: createdCode, transport }),
    );
    expect(guestHook.result.current.online.roomCode).toBeNull();
    expect(guestHook.result.current.online.invitedRoomCode).toBe(createdCode);

    await act(async () => {
      guestHook.result.current.setPlayerName('player1', 'Ana');
      guestHook.result.current.joinOnlineRoom(createdCode ?? '');
      await Promise.resolve();
    });
    expect(hostHook.result.current.online.status).toBe('connected');
    expect(guestHook.result.current.online.status).toBe('connected');

    await act(async () => {
      hostHook.result.current.selectTile(0);
    });
    expect(guestHook.result.current.board[0]).toBe('X');

    // Save each tab's session snapshot separately to simulate isolated browser tab sessionStorage.
    const hostSavedSession = JSON.stringify({
      roomCode: createdCode,
      rolePreference: 'host',
      clientId: hostClientId,
      roundSeq: hostHook.result.current.online.roundSeq,
      startingMark: hostHook.result.current.online.startingMark,
      board: hostHook.result.current.board,
      moveLog: hostHook.result.current.moveLog,
      matchHistory: hostHook.result.current.matchHistory,
    });
    const guestSavedSession = JSON.stringify({
      roomCode: createdCode,
      rolePreference: 'guest',
      clientId: guestHook.result.current.online.localClientId,
      roundSeq: guestHook.result.current.online.roundSeq,
      startingMark: guestHook.result.current.online.startingMark,
      board: guestHook.result.current.board,
      moveLog: guestHook.result.current.moveLog,
      matchHistory: guestHook.result.current.matchHistory,
    });

    // Reload guest tab with guest's tab sessionStorage.
    guestHook.unmount();
    window.sessionStorage.setItem(TIC_TAC_TOE_SESSION_STORAGE_KEY, guestSavedSession);
    guestHook = renderHook(() =>
      useTicTacToeGame(defaultNames, { initialRoomCode: createdCode, transport }),
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(guestHook.result.current.online.roomCode).toBe(createdCode);
    expect(guestHook.result.current.online.status).toBe('connected');
    expect(guestHook.result.current.online.localSeat).toBe('player2');
    expect(guestHook.result.current.board[0]).toBe('X');

    // Reload host tab within the reconnect grace window: guest waits briefly then reconnects.
    hostHook.unmount();
    await act(async () => {
      vi.advanceTimersByTime(1000);
      await Promise.resolve();
    });
    expect(guestHook.result.current.online.status).toBe('waiting');

    window.sessionStorage.setItem(TIC_TAC_TOE_SESSION_STORAGE_KEY, hostSavedSession);
    hostHook = renderHook(() =>
      useTicTacToeGame(defaultNames, { initialRoomCode: createdCode, transport }),
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(hostHook.result.current.online.status).toBe('connected');
    expect(guestHook.result.current.online.status).toBe('connected');
    expect(hostHook.result.current.board[0]).toBe('X');
    expect(guestHook.result.current.board[0]).toBe('X');

    // Explicit leave clears the tab session so a subsequent reload returns to setup.
    await act(async () => {
      guestHook.result.current.leaveOnlineRoom();
      hostHook.result.current.leaveOnlineRoom();
    });
    expect(window.sessionStorage.getItem(TIC_TAC_TOE_SESSION_STORAGE_KEY)).toBeNull();
  });

  it('calls supabase.removeChannel for both room and lobby channels when the hook unmounts', async () => {
    const activeChannels = new Set<object>();
    const createdChannels: Array<{ topic: string; channel: object }> = [];

    const fakeSupabase = {
      channel: vi.fn((topic: string) => {
        const channel = {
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
        activeChannels.add(channel);
        createdChannels.push({ topic, channel });
        return channel;
      }),
      removeChannel: vi.fn(async (channel: object) => {
        activeChannels.delete(channel);
        return 'ok';
      }),
    } as unknown as SupabaseClient;

    const transport = createSupabaseRoomTransport({
      readConfig: () => ({
        url: 'https://demo.supabase.co',
        publishableKey: 'sb_publishable_demo',
      }),
      clientFactory: () => fakeSupabase,
    });

    const hook = renderHook(() => useTicTacToeGame(defaultNames, { transport }));

    // Public room creation subscribes to the room channel and advertises on the lobby channel.
    await act(async () => {
      hook.result.current.createOnlineRoom('public');
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(activeChannels.size).toBe(2);

    await act(async () => {
      hook.unmount();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(activeChannels.size).toBe(0);
    expect(fakeSupabase.removeChannel).toHaveBeenCalledTimes(createdChannels.length);
  });

  it('removes active channels on pagehide and reconnects on bfcache pageshow via useEffect', async () => {
    const activeChannels = new Set<object>();
    const untrackCalls: Array<ReturnType<typeof vi.fn>> = [];

    const fakeSupabase = {
      channel: vi.fn(() => {
        const untrack = vi.fn(async () => 'ok');
        untrackCalls.push(untrack);
        const channel = {
          on: vi.fn(() => channel),
          subscribe: vi.fn((callback: (status: string) => void) => {
            callback('SUBSCRIBED');
            return channel;
          }),
          presenceState: vi.fn(() => ({})),
          track: vi.fn(async () => 'ok'),
          untrack,
          send: vi.fn(async () => 'ok'),
        };
        activeChannels.add(channel);
        return channel;
      }),
      removeChannel: vi.fn(async (channel: object) => {
        activeChannels.delete(channel);
        return 'ok';
      }),
    } as unknown as SupabaseClient;

    const transport = createSupabaseRoomTransport({
      readConfig: () => ({
        url: 'https://demo.supabase.co',
        publishableKey: 'sb_publishable_demo',
      }),
      clientFactory: () => fakeSupabase,
    });

    const hook = renderHook(() => useTicTacToeGame(defaultNames, { transport }));

    await act(async () => {
      hook.result.current.createOnlineRoom('public');
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(activeChannels.size).toBe(2);
    const untrackCountBeforePageHide = untrackCalls.reduce(
      (sum, spy) => sum + spy.mock.calls.length,
      0,
    );

    await act(async () => {
      window.dispatchEvent(new Event('pagehide'));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(activeChannels.size).toBe(0);
    expect(untrackCalls.reduce((sum, spy) => sum + spy.mock.calls.length, 0)).toBe(
      untrackCountBeforePageHide,
    );

    const persistedPageShow = new Event('pageshow');
    Object.defineProperty(persistedPageShow, 'persisted', { value: true });

    await act(async () => {
      window.dispatchEvent(persistedPageShow);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(activeChannels.size).toBe(2);

    await act(async () => {
      hook.unmount();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(activeChannels.size).toBe(0);
  });

  it('removes the room channel via useEffect cleanup on connection error and reconnects cleanly', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const activeChannels = new Set<object>();
    let roomSubscribeCallback: ((status: string, err?: Error) => void) | undefined;

    const fakeSupabase = {
      channel: vi.fn((topic: string) => {
        const channel = {
          on: vi.fn(() => channel),
          subscribe: vi.fn((callback: (status: string, err?: Error) => void) => {
            if (topic.includes(':room:')) {
              roomSubscribeCallback = callback;
            }
            callback('SUBSCRIBED');
            return channel;
          }),
          presenceState: vi.fn(() => ({})),
          track: vi.fn(async () => 'ok'),
          untrack: vi.fn(async () => 'ok'),
          send: vi.fn(async () => 'ok'),
        };
        activeChannels.add(channel);
        return channel;
      }),
      removeChannel: vi.fn(async (channel: object) => {
        activeChannels.delete(channel);
        return 'ok';
      }),
    } as unknown as SupabaseClient;

    const transport = createSupabaseRoomTransport({
      readConfig: () => ({
        url: 'https://demo.supabase.co',
        publishableKey: 'sb_publishable_demo',
      }),
      clientFactory: () => fakeSupabase,
    });

    const hook = renderHook(() => useTicTacToeGame(defaultNames, { transport }));

    await act(async () => {
      hook.result.current.createOnlineRoom('private');
      await Promise.resolve();
      await Promise.resolve();
    });

    const roomCode = hook.result.current.online.roomCode;
    expect(roomCode).toBeTruthy();
    expect(activeChannels.size).toBe(1);

    await act(async () => {
      roomSubscribeCallback?.('CHANNEL_ERROR', new Error('socket lost'));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(hook.result.current.online.status).toBe('error');
    expect(hook.result.current.online.roomCode).toBe(roomCode);
    expect(activeChannels.size).toBe(0);

    await act(async () => {
      hook.result.current.reconnectOnlineRoom();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(hook.result.current.online.status).toBe('waiting');
    expect(activeChannels.size).toBe(1);

    await act(async () => {
      hook.result.current.leaveOnlineRoom();
      await Promise.resolve();
      await Promise.resolve();
    });

    // Room channel is removed; lobby channel connects for setup browsing.
    expect(hook.result.current.online.roomCode).toBeNull();
    expect(activeChannels.size).toBe(1);

    await act(async () => {
      hook.unmount();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(activeChannels.size).toBe(0);
  });
});
