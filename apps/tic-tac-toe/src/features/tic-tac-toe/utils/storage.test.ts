import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_BOT_COLOR,
  DEFAULT_PLAYER1_COLOR,
  DEFAULT_PLAYER2_COLOR,
  MAX_MATCH_HISTORY_ITEMS,
  PLAYER_NAME_MAX_LENGTH,
  TIC_TAC_TOE_SESSION_STORAGE_KEY,
  TIC_TAC_TOE_STORAGE_KEY,
} from '../constants/game-config';
import {
  clearOnlineRoomSession,
  getDefaultPersistedState,
  loadOnlineRoomSession,
  loadTicTacToeState,
  parsePersistedOnlineRoomSession,
  parsePersistedTicTacToeState,
  saveOnlineRoomSession,
  saveTicTacToeState,
} from './storage';

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('tic-tac-toe storage', () => {
  it('returns defaults for null, corrupted, or non-object JSON', () => {
    const defaults = getDefaultPersistedState();
    expect(parsePersistedTicTacToeState(null)).toEqual(defaults);
    expect(parsePersistedTicTacToeState('{bad json')).toEqual(defaults);
    expect(parsePersistedTicTacToeState('["not-an-object"]')).toEqual(defaults);
  });

  it('sanitizes invalid fields and drops malformed match history rows', () => {
    const raw = JSON.stringify({
      mode: 'multiplayer',
      difficulty: 'impossible',
      soundEnabled: 'yes',
      player1: { name: 'A'.repeat(40), color: '#2563EB' },
      player2: { name: 123, color: 'not-hex' },
      bot: null,
      matchHistory: [
        {
          id: 'm1',
          gameNumber: 1,
          mode: 'single',
          difficulty: 'hard',
          player1Name: 'Kyle',
          player1Color: '#0f766e',
          player2Name: 'Bot',
          player2Color: '#2563eb',
          winnerRole: 'draw',
          winnerMark: 'X',
          winnerName: 'ShouldBeNull',
          totalMoves: 9,
          playedAt: '2026-11-18T12:00:00.000Z',
        },
        {
          id: 'bad-row',
          gameNumber: 0,
          totalMoves: 12,
        },
      ],
    });

    const parsed = parsePersistedTicTacToeState(raw);
    expect(parsed.mode).toBe('multiplayer');
    expect(parsed.difficulty).toBe('medium');
    expect(parsed.soundEnabled).toBe(true);
    expect(parsed.player1).toEqual({
      name: 'A'.repeat(PLAYER_NAME_MAX_LENGTH),
      color: '#2563eb',
    });
    expect(parsed.player2).toEqual({
      name: '',
      color: DEFAULT_PLAYER2_COLOR,
    });
    expect(parsed.bot).toEqual({
      name: '',
      color: DEFAULT_BOT_COLOR,
    });
    expect(parsed.matchHistory).toHaveLength(1);
    expect(parsed.matchHistory[0]?.winnerMark).toBeNull();
    expect(parsed.matchHistory[0]?.winnerName).toBeNull();
  });

  it('preserves online mode in persisted state and match history records', () => {
    const raw = JSON.stringify({
      mode: 'online',
      matchHistory: [
        {
          id: 'online-1',
          gameNumber: 2,
          mode: 'online',
          difficulty: 'hard',
          player1Name: 'Kyle',
          player1Color: '#0f766e',
          player2Name: 'Ana',
          player2Color: '#7c3aed',
          winnerRole: 'player2',
          winnerMark: 'O',
          winnerName: 'Ana',
          totalMoves: 6,
          playedAt: '2026-11-18T12:10:00.000Z',
        },
      ],
    });

    const parsed = parsePersistedTicTacToeState(raw);
    expect(parsed.mode).toBe('online');
    expect(parsed.matchHistory[0]?.mode).toBe('online');
    expect(parsed.matchHistory[0]?.difficulty).toBeNull();
  });

  it('caps parsed match history at MAX_MATCH_HISTORY_ITEMS', () => {
    const items = Array.from({ length: MAX_MATCH_HISTORY_ITEMS + 10 }, (_, idx) => ({
      id: `m-${idx}`,
      gameNumber: idx + 1,
      mode: 'single',
      difficulty: 'easy',
      player1Name: 'P1',
      player1Color: DEFAULT_PLAYER1_COLOR,
      player2Name: 'Bot',
      player2Color: DEFAULT_BOT_COLOR,
      winnerRole: 'player1',
      winnerMark: 'X',
      winnerName: 'P1',
      totalMoves: 5,
      playedAt: '2026-11-18T12:00:00.000Z',
    }));

    const parsed = parsePersistedTicTacToeState(JSON.stringify({ matchHistory: items }));
    expect(parsed.matchHistory).toHaveLength(MAX_MATCH_HISTORY_ITEMS);
  });

  it('saves and loads state via localStorage and degrades gracefully if storage throws', () => {
    const state = {
      ...getDefaultPersistedState(),
      mode: 'multiplayer' as const,
      player1: { name: 'Ana', color: '#7c3aed' },
    };

    saveTicTacToeState(state);
    expect(window.localStorage.getItem(TIC_TAC_TOE_STORAGE_KEY)).toBeTruthy();
    expect(loadTicTacToeState()).toEqual(state);

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });

    expect(() => saveTicTacToeState(state)).not.toThrow();
    expect(loadTicTacToeState()).toEqual(getDefaultPersistedState());
  });

  it('validates, saves, loads, and clears tab-scoped online room sessions in sessionStorage', () => {
    expect(parsePersistedOnlineRoomSession(null)).toBeNull();
    expect(parsePersistedOnlineRoomSession('{bad json')).toBeNull();
    expect(
      parsePersistedOnlineRoomSession(
        JSON.stringify({
          roomCode: 'bad',
          rolePreference: 'host',
          clientId: 'c1',
          roundSeq: 1,
          startingMark: 'X',
          board: Array(9).fill(null),
          moveLog: [],
          matchHistory: [],
        }),
      ),
    ).toBeNull();

    const session = {
      roomCode: 'K7M9P2',
      rolePreference: 'host' as const,
      clientId: 'client-host-1',
      roundSeq: 2,
      startingMark: 'O' as const,
      board: ['O', null, null, null, null, null, null, null, null] as const,
      moveLog: [
        {
          id: 3,
          moveNumber: 1,
          mark: 'O' as const,
          playerRole: 'player2' as const,
          playerName: 'Ana',
          playerColor: '#7c3aed',
          cellIndex: 0,
          cellCode: 'A1',
          boardAfter: ['O', null, null, null, null, null, null, null, null] as const,
        },
      ],
      matchHistory: [
        {
          id: 'online-1',
          gameNumber: 1,
          mode: 'online' as const,
          difficulty: null,
          player1Name: 'Kyle',
          player1Color: DEFAULT_PLAYER1_COLOR,
          player2Name: 'Ana',
          player2Color: '#7c3aed',
          winnerRole: 'player1' as const,
          winnerMark: 'X' as const,
          winnerName: 'Kyle',
          totalMoves: 5,
          playedAt: '2026-11-19T09:00:00.000Z',
        },
      ],
    };

    saveOnlineRoomSession(session);
    expect(window.sessionStorage.getItem(TIC_TAC_TOE_SESSION_STORAGE_KEY)).toBeTruthy();
    expect(loadOnlineRoomSession()).toEqual(session);

    // Clearing with a mismatched clientId leaves the owner's session intact.
    clearOnlineRoomSession('other-client');
    expect(loadOnlineRoomSession()).toEqual(session);

    // Clearing with the matching clientId removes the session.
    clearOnlineRoomSession('client-host-1');
    expect(loadOnlineRoomSession()).toBeNull();
  });
});
