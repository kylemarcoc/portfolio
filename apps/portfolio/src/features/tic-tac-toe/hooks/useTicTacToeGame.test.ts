import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { OnlineRoomHandlers, OnlineRoomTransport } from '../api/supabase-realtime';
import { TIC_TAC_TOE_STORAGE_KEY } from '../constants/game-config';
import type { OnlineParticipant } from '../types/tic-tac-toe.types';
import { useTicTacToeGame } from './useTicTacToeGame';

const defaultNames = {
  player1Name: 'Player 1',
  player2Name: 'Player 2',
  botName: 'Bot',
};

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('useTicTacToeGame', () => {
  it('defaults to online mode regardless of persisted storage and ignores non-online modes', () => {
    window.localStorage.setItem(
      TIC_TAC_TOE_STORAGE_KEY,
      JSON.stringify({ mode: 'single', difficulty: 'hard', soundEnabled: false }),
    );

    const { result } = renderHook(() => useTicTacToeGame(defaultNames));

    expect(result.current.mode).toBe('online');
    expect(result.current.isBotTurn).toBe(false);
    expect(result.current.canUndo).toBe(false);
    expect(result.current.soundEnabled).toBe(false);

    act(() => {
      result.current.setMode('multiplayer');
    });
    expect(result.current.mode).toBe('online');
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
    interface PeerEntry {
      clientId: string;
      roomCode: string;
      participant: OnlineParticipant;
      handlers: OnlineRoomHandlers;
    }

    const rooms = new Map<string, Map<string, PeerEntry>>();
    const broadcastPresence = (roomCode: string) => {
      const room = rooms.get(roomCode);
      if (!room) return;
      const participants = [...room.values()].map((entry) => entry.participant);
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
          handlers,
        };
        room.set(localParticipant.clientId, entry);
        queueMicrotask(() => {
          if (rooms.get(roomCode)?.has(localParticipant.clientId)) {
            handlers.onSubscribed();
            broadcastPresence(roomCode);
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
            current.delete(localParticipant.clientId);
            if (current.size === 0) {
              rooms.delete(roomCode);
            } else {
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

    // Undo stays disabled in online mode; Play again syncs across both players
    expect(hostHook.result.current.canUndo).toBe(false);
    await act(async () => {
      guestHook.result.current.startNewRound();
    });
    expect(hostHook.result.current.board.every((cell) => cell === null)).toBe(true);
    expect(hostHook.result.current.online.roundSeq).toBe(2);
    expect(guestHook.result.current.online.roundSeq).toBe(2);

    // Leaving the room resets connection cleanly
    await act(async () => {
      guestHook.result.current.leaveOnlineRoom();
    });
    expect(hostHook.result.current.online.status).toBe('waiting');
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
});
