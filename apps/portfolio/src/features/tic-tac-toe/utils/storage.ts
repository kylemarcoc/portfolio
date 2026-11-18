import { readStorageItem, writeStorageItem } from '@/shared/lib/storage';
import {
  DEFAULT_BOT_COLOR,
  DEFAULT_PLAYER1_COLOR,
  DEFAULT_PLAYER2_COLOR,
  MAX_MATCH_HISTORY_ITEMS,
  PLAYER_NAME_MAX_LENGTH,
  TIC_TAC_TOE_STORAGE_KEY,
} from '../constants/game-config';
import type {
  BotDifficulty,
  GameMode,
  MatchRecord,
  PersistedTicTacToeState,
  PlayerConfig,
  PlayerMark,
  PlayerRole,
} from '../types/tic-tac-toe.types';
import { normalizeHexColor } from './game-engine';

export function getDefaultPersistedState(): PersistedTicTacToeState {
  return {
    mode: 'online',
    difficulty: 'medium',
    soundEnabled: true,
    player1: { name: '', color: DEFAULT_PLAYER1_COLOR },
    player2: { name: '', color: DEFAULT_PLAYER2_COLOR },
    bot: { name: '', color: DEFAULT_BOT_COLOR },
    matchHistory: [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseMode(value: unknown): GameMode {
  if (value === 'single' || value === 'multiplayer' || value === 'online') {
    return value;
  }
  return 'online';
}

function parseDifficulty(value: unknown): BotDifficulty {
  if (value === 'easy' || value === 'medium' || value === 'hard') {
    return value;
  }
  return 'medium';
}

function parsePlayerName(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.slice(0, PLAYER_NAME_MAX_LENGTH);
}

function parsePlayerConfig(value: unknown, fallbackColor: string): PlayerConfig {
  if (!isRecord(value)) {
    return { name: '', color: fallbackColor };
  }
  return {
    name: parsePlayerName(value.name),
    color: normalizeHexColor(value.color, fallbackColor),
  };
}

function parseWinnerRole(value: unknown): PlayerRole | 'draw' | null {
  if (value === 'player1' || value === 'player2' || value === 'draw') {
    return value;
  }
  return null;
}

function parseWinnerMark(value: unknown): PlayerMark | null {
  if (value === 'X' || value === 'O') {
    return value;
  }
  return null;
}

function parseMatchRecord(value: unknown): MatchRecord | null {
  if (!isRecord(value)) {
    return null;
  }

  const winnerRole = parseWinnerRole(value.winnerRole);
  if (
    typeof value.id !== 'string' ||
    !value.id ||
    typeof value.gameNumber !== 'number' ||
    !Number.isSafeInteger(value.gameNumber) ||
    value.gameNumber < 1 ||
    typeof value.player1Name !== 'string' ||
    typeof value.player2Name !== 'string' ||
    typeof value.totalMoves !== 'number' ||
    !Number.isSafeInteger(value.totalMoves) ||
    value.totalMoves < 1 ||
    value.totalMoves > 9 ||
    typeof value.playedAt !== 'string' ||
    winnerRole === null
  ) {
    return null;
  }

  const mode = parseMode(value.mode);
  const difficulty =
    mode === 'single' &&
    (value.difficulty === 'easy' || value.difficulty === 'medium' || value.difficulty === 'hard')
      ? value.difficulty
      : null;

  return {
    id: value.id,
    gameNumber: value.gameNumber,
    mode,
    difficulty,
    player1Name: value.player1Name.slice(0, PLAYER_NAME_MAX_LENGTH),
    player1Color: normalizeHexColor(value.player1Color, DEFAULT_PLAYER1_COLOR),
    player2Name: value.player2Name.slice(0, PLAYER_NAME_MAX_LENGTH),
    player2Color: normalizeHexColor(value.player2Color, DEFAULT_PLAYER2_COLOR),
    winnerRole,
    winnerMark: winnerRole === 'draw' ? null : parseWinnerMark(value.winnerMark),
    winnerName:
      winnerRole === 'draw' || typeof value.winnerName !== 'string'
        ? null
        : value.winnerName.slice(0, PLAYER_NAME_MAX_LENGTH),
    totalMoves: value.totalMoves,
    playedAt: value.playedAt,
  };
}

/** Validates raw JSON from localStorage into a safe TicTacToe state with defaults. */
export function parsePersistedTicTacToeState(raw: string | null): PersistedTicTacToeState {
  const defaults = getDefaultPersistedState();
  if (!raw) {
    return defaults;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return defaults;
  }

  if (!isRecord(parsed)) {
    return defaults;
  }

  const matchHistory: MatchRecord[] = [];
  if (Array.isArray(parsed.matchHistory)) {
    for (const item of parsed.matchHistory) {
      const record = parseMatchRecord(item);
      if (record !== null) {
        matchHistory.push(record);
      }
      if (matchHistory.length >= MAX_MATCH_HISTORY_ITEMS) {
        break;
      }
    }
  }

  return {
    mode: parseMode(parsed.mode),
    difficulty: parseDifficulty(parsed.difficulty),
    soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    player1: parsePlayerConfig(parsed.player1, DEFAULT_PLAYER1_COLOR),
    player2: parsePlayerConfig(parsed.player2, DEFAULT_PLAYER2_COLOR),
    bot: parsePlayerConfig(parsed.bot, DEFAULT_BOT_COLOR),
    matchHistory,
  };
}

/** Reads and validates persisted Tic Tac Toe preferences and match history. */
export function loadTicTacToeState(): PersistedTicTacToeState {
  return parsePersistedTicTacToeState(readStorageItem(TIC_TAC_TOE_STORAGE_KEY));
}

/** Persists Tic Tac Toe preferences and match history safely to localStorage. */
export function saveTicTacToeState(state: PersistedTicTacToeState): void {
  try {
    writeStorageItem(TIC_TAC_TOE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Keep session interactive even if serialization or storage fails.
  }
}
