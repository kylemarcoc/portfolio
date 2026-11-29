import {
  readSessionStorageItem,
  readStorageItem,
  removeSessionStorageItem,
  writeSessionStorageItem,
  writeStorageItem,
} from '@/shared/lib/storage';
import {
  DEFAULT_BOT_COLOR,
  DEFAULT_PLAYER1_COLOR,
  DEFAULT_PLAYER2_COLOR,
  MAX_MATCH_HISTORY_ITEMS,
  PLAYER_NAME_MAX_LENGTH,
  TIC_TAC_TOE_SESSION_STORAGE_KEY,
  TIC_TAC_TOE_STORAGE_KEY,
} from '../constants/game-config';
import type {
  BoardState,
  BotDifficulty,
  CellValue,
  GameMode,
  MatchRecord,
  MoveRecord,
  OnlineRolePreference,
  OnlineRoomVisibility,
  PersistedOnlineRoomSession,
  PersistedTicTacToeState,
  PlayerConfig,
  PlayerMark,
  PlayerRole,
} from '../types/tic-tac-toe.types';
import { getCellPosition, getTurnMark, normalizeHexColor } from './game-engine';
import { normalizeRoomCode } from './online-protocol';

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

function parseCellValue(value: unknown): CellValue {
  if (value === 'X' || value === 'O' || value === null) {
    return value;
  }
  return null;
}

function isValidBoardArray(value: unknown): value is BoardState {
  return (
    Array.isArray(value) &&
    value.length === 9 &&
    value.every((cell) => cell === 'X' || cell === 'O' || cell === null)
  );
}

/** Validates raw JSON from sessionStorage into an active tab-scoped online room session. */
export function parsePersistedOnlineRoomSession(
  raw: string | null,
): PersistedOnlineRoomSession | null {
  if (!raw) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed)) {
    return null;
  }

  const roomCode = normalizeRoomCode(parsed.roomCode);
  const rolePreference: OnlineRolePreference | null =
    parsed.rolePreference === 'host' || parsed.rolePreference === 'guest'
      ? parsed.rolePreference
      : null;
  const clientId = typeof parsed.clientId === 'string' ? parsed.clientId.trim() : '';
  const startingMark: PlayerMark | null =
    parsed.startingMark === 'X' || parsed.startingMark === 'O' ? parsed.startingMark : null;

  if (
    roomCode === null ||
    rolePreference === null ||
    !clientId ||
    typeof parsed.roundSeq !== 'number' ||
    !Number.isSafeInteger(parsed.roundSeq) ||
    parsed.roundSeq < 1 ||
    startingMark === null ||
    !isValidBoardArray(parsed.board) ||
    !Array.isArray(parsed.moveLog) ||
    parsed.moveLog.length > 9
  ) {
    return null;
  }

  const moveLog: MoveRecord[] = [];
  for (let index = 0; index < parsed.moveLog.length; index += 1) {
    const rawMove = parsed.moveLog[index];
    if (!isRecord(rawMove)) {
      return null;
    }
    if (
      typeof rawMove.cellIndex !== 'number' ||
      !Number.isSafeInteger(rawMove.cellIndex) ||
      rawMove.cellIndex < 0 ||
      rawMove.cellIndex > 8 ||
      (rawMove.mark !== 'X' && rawMove.mark !== 'O') ||
      typeof rawMove.playerName !== 'string' ||
      !isValidBoardArray(rawMove.boardAfter)
    ) {
      return null;
    }

    const expectedMoveNumber = index + 1;
    const expectedMark = getTurnMark(index, startingMark);
    if (rawMove.mark !== expectedMark) {
      return null;
    }

    const playerRole: PlayerRole = expectedMark === 'X' ? 'player1' : 'player2';
    const fallbackColor = playerRole === 'player1' ? DEFAULT_PLAYER1_COLOR : DEFAULT_PLAYER2_COLOR;
    const position = getCellPosition(rawMove.cellIndex);

    moveLog.push({
      id:
        typeof rawMove.id === 'number' && Number.isSafeInteger(rawMove.id) && rawMove.id >= 1
          ? rawMove.id
          : expectedMoveNumber,
      moveNumber: expectedMoveNumber,
      mark: expectedMark,
      playerRole,
      playerName: rawMove.playerName.slice(0, PLAYER_NAME_MAX_LENGTH),
      playerColor: normalizeHexColor(rawMove.playerColor, fallbackColor),
      cellIndex: rawMove.cellIndex,
      cellCode: position.code,
      boardAfter: rawMove.boardAfter.map(parseCellValue),
    });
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

  const visibility: OnlineRoomVisibility | undefined =
    parsed.visibility === 'public' || parsed.visibility === 'private'
      ? parsed.visibility
      : undefined;

  const latestMatch = matchHistory[0];
  const pendingResult = isRecord(parsed.pendingGuestResult) ? parsed.pendingGuestResult : null;
  const pendingGuestResult =
    rolePreference === 'guest' &&
    moveLog[moveLog.length - 1]?.mark === 'O' &&
    latestMatch?.mode === 'online' &&
    latestMatch.totalMoves === moveLog.length &&
    pendingResult?.matchId === latestMatch.id
      ? { matchId: latestMatch.id }
      : undefined;
  const evictedMatch =
    pendingGuestResult && pendingResult && matchHistory.length === MAX_MATCH_HISTORY_ITEMS
      ? parseMatchRecord(pendingResult.evictedMatch)
      : null;
  const oldestMatch = matchHistory[matchHistory.length - 1];

  return {
    roomCode,
    rolePreference,
    ...(visibility ? { visibility } : {}),
    clientId,
    roundSeq: parsed.roundSeq,
    startingMark,
    board: parsed.board.map(parseCellValue),
    moveLog,
    matchHistory,
    ...(pendingGuestResult
      ? {
          pendingGuestResult: {
            ...pendingGuestResult,
            ...(evictedMatch && oldestMatch && evictedMatch.gameNumber < oldestMatch.gameNumber
              ? { evictedMatch }
              : {}),
          },
        }
      : {}),
  };
}

/** Reads the tab-scoped active online room session from sessionStorage. */
export function loadOnlineRoomSession(): PersistedOnlineRoomSession | null {
  return parsePersistedOnlineRoomSession(readSessionStorageItem(TIC_TAC_TOE_SESSION_STORAGE_KEY));
}

/** Saves the tab-scoped active online room session to sessionStorage so reloads stay in the room. */
export function saveOnlineRoomSession(session: PersistedOnlineRoomSession): void {
  try {
    writeSessionStorageItem(TIC_TAC_TOE_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Keep session interactive even if serialization or storage fails.
  }
}

/** Clears the tab-scoped active online room session, optionally scoped to a specific clientId owner. */
export function clearOnlineRoomSession(expectedClientId?: string): void {
  if (expectedClientId !== undefined) {
    const existing = loadOnlineRoomSession();
    if (existing !== null && existing.clientId !== expectedClientId) {
      return;
    }
  }
  removeSessionStorageItem(TIC_TAC_TOE_SESSION_STORAGE_KEY);
}
