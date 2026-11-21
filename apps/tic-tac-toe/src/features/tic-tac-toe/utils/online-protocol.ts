import {
  DEFAULT_PLAYER1_COLOR,
  DEFAULT_PLAYER2_COLOR,
  ONLINE_ROOM_CODE_ALPHABET,
  ONLINE_ROOM_CODE_LENGTH,
  ONLINE_ROOM_MAX_LENGTH,
  ONLINE_ROOM_MIN_LENGTH,
  PLAYER_NAME_MAX_LENGTH,
} from '../constants/game-config';
import type {
  BoardState,
  CellValue,
  MoveRecord,
  OnlineLobbyRoom,
  OnlineParticipant,
  OnlineRolePreference,
  PlayerMark,
  PlayerRole,
} from '../types/tic-tac-toe.types';
import { getCellPosition, getTurnMark, normalizeHexColor } from './game-engine';

export interface OnlineMoveMessage {
  clientId: string;
  roundSeq: number;
  moveNumber: number;
  cellIndex: number;
  mark: PlayerMark;
  playerName: string;
  playerColor: string;
  playedAt: string;
  matchId: string;
}

export interface OnlineNewRoundMessage {
  clientId: string;
  nextRoundSeq: number;
  startingMark: PlayerMark;
}

export interface OnlineProfileMessage {
  clientId: string;
  name: string;
  color: string;
}

export interface OnlineSnapshotMessage {
  clientId: string;
  roundSeq: number;
  startingMark: PlayerMark;
  board: BoardState;
  moveLog: readonly MoveRecord[];
}

export interface OnlineSnapshotRequestMessage {
  clientId: string;
}

export interface SeatAssignment {
  host: OnlineParticipant | null;
  guest: OnlineParticipant | null;
  localSeat: PlayerRole | null;
  isRoomFull: boolean;
}

const ROOM_CODE_PATTERN = new RegExp(
  `^[A-Z0-9]{${ONLINE_ROOM_MIN_LENGTH},${ONLINE_ROOM_MAX_LENGTH}}$`,
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Normalizes and validates user/URL room codes before building a Realtime topic. */
export function normalizeRoomCode(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '');
  return ROOM_CODE_PATTERN.test(cleaned) ? cleaned : null;
}

/** Extracts and normalizes a room code from either a raw code or a pasted ?room= invite link. */
export function extractRoomCode(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const direct = normalizeRoomCode(raw);
  if (direct !== null) {
    return direct;
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsedUrl = trimmed.startsWith('?')
      ? new URL(trimmed, 'https://example.invalid')
      : /^[a-zA-Z][a-zA-Z\d+.-]*:\/\//.test(trimmed)
        ? new URL(trimmed)
        : trimmed.includes('?') || trimmed.includes('/')
          ? new URL(
              trimmed.startsWith('/') ? trimmed : `https://${trimmed}`,
              'https://example.invalid',
            )
          : null;
    if (parsedUrl) {
      return normalizeRoomCode(parsedUrl.searchParams.get('room'));
    }
  } catch {
    return null;
  }

  return null;
}

/** Generates a 6-character room code using Web Crypto when available. */
export function generateRoomCode(): string {
  const alphabet = ONLINE_ROOM_CODE_ALPHABET;
  const result: string[] = [];

  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const bytes = new Uint32Array(ONLINE_ROOM_CODE_LENGTH);
    globalThis.crypto.getRandomValues(bytes);
    for (let index = 0; index < ONLINE_ROOM_CODE_LENGTH; index += 1) {
      result.push(alphabet[bytes[index] % alphabet.length] ?? 'A');
    }
    return result.join('');
  }

  for (let index = 0; index < ONLINE_ROOM_CODE_LENGTH; index += 1) {
    result.push(alphabet[Math.floor(Math.random() * alphabet.length)] ?? 'A');
  }
  return result.join('');
}

/** Picks a random starting mark ('X' or 'O') with uniform probability. */
export function pickRandomStartingMark(randomFn?: () => number): PlayerMark {
  if (randomFn) {
    return randomFn() < 0.5 ? 'X' : 'O';
  }
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const bytes = new Uint8Array(1);
    globalThis.crypto.getRandomValues(bytes);
    return (bytes[0] ?? 0) % 2 === 0 ? 'X' : 'O';
  }
  return Math.random() < 0.5 ? 'X' : 'O';
}

/** Generates a per-tab opaque identifier for distinguishing clients in the same room. */
export function generateOpaqueClientId(): string {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return globalThis.crypto.randomUUID();
  }
  return `client-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Validates raw Supabase Presence state entries into sanitized participant records. */
export function parsePresenceState(rawState: unknown): OnlineParticipant[] {
  if (!isRecord(rawState)) {
    return [];
  }

  const byClientId = new Map<string, OnlineParticipant>();

  for (const entries of Object.values(rawState)) {
    if (!Array.isArray(entries)) {
      continue;
    }

    for (const rawEntry of entries) {
      if (!isRecord(rawEntry)) {
        continue;
      }

      const clientId = typeof rawEntry.clientId === 'string' ? rawEntry.clientId.trim() : '';
      if (!clientId) {
        continue;
      }

      const rolePreference: OnlineRolePreference =
        rawEntry.rolePreference === 'host' ? 'host' : 'guest';
      const joinedAt =
        typeof rawEntry.joinedAt === 'number' &&
        Number.isFinite(rawEntry.joinedAt) &&
        rawEntry.joinedAt >= 0
          ? rawEntry.joinedAt
          : 0;
      const name =
        typeof rawEntry.name === 'string' ? rawEntry.name.slice(0, PLAYER_NAME_MAX_LENGTH) : '';
      const fallbackColor =
        rolePreference === 'host' ? DEFAULT_PLAYER1_COLOR : DEFAULT_PLAYER2_COLOR;
      const color = normalizeHexColor(rawEntry.color, fallbackColor);
      const startingMark: PlayerMark | undefined =
        rawEntry.startingMark === 'X' || rawEntry.startingMark === 'O'
          ? rawEntry.startingMark
          : undefined;

      const existing = byClientId.get(clientId);
      if (!existing) {
        byClientId.set(clientId, {
          clientId,
          rolePreference,
          joinedAt,
          name,
          color,
          ...(startingMark ? { startingMark } : {}),
        });
      } else {
        const resolvedStartingMark = startingMark ?? existing.startingMark;
        byClientId.set(clientId, {
          clientId,
          rolePreference:
            existing.rolePreference === 'host' || rolePreference === 'host' ? 'host' : 'guest',
          joinedAt: Math.min(existing.joinedAt, joinedAt),
          name: name || existing.name,
          color,
          ...(resolvedStartingMark ? { startingMark: resolvedStartingMark } : {}),
        });
      }
    }
  }

  return [...byClientId.values()];
}

/** Validates raw Supabase Lobby Presence entries into open public room listings. */
export function parseLobbyPresenceState(rawState: unknown): OnlineLobbyRoom[] {
  if (!isRecord(rawState)) {
    return [];
  }

  const byRoomCode = new Map<string, OnlineLobbyRoom>();

  for (const entries of Object.values(rawState)) {
    if (!Array.isArray(entries)) {
      continue;
    }

    for (const rawEntry of entries) {
      if (!isRecord(rawEntry)) {
        continue;
      }

      const roomCode = normalizeRoomCode(rawEntry.roomCode);
      const hostClientId =
        typeof rawEntry.hostClientId === 'string' ? rawEntry.hostClientId.trim() : '';
      if (!roomCode || !hostClientId) {
        continue;
      }

      const hostName =
        typeof rawEntry.hostName === 'string'
          ? rawEntry.hostName.slice(0, PLAYER_NAME_MAX_LENGTH)
          : '';
      const hostColor = normalizeHexColor(rawEntry.hostColor, DEFAULT_PLAYER1_COLOR);
      const createdAt =
        typeof rawEntry.createdAt === 'number' &&
        Number.isFinite(rawEntry.createdAt) &&
        rawEntry.createdAt >= 0
          ? rawEntry.createdAt
          : 0;

      const existing = byRoomCode.get(roomCode);
      if (!existing || createdAt >= existing.createdAt) {
        byRoomCode.set(roomCode, {
          roomCode,
          hostClientId,
          hostName,
          hostColor,
          createdAt,
        });
      }
    }
  }

  return [...byRoomCode.values()].sort((a, b) => {
    if (a.createdAt !== b.createdAt) {
      return b.createdAt - a.createdAt;
    }
    return a.roomCode.localeCompare(b.roomCode);
  });
}

/**
 * Deterministically assigns seat 1 (host / X) and seat 2 (guest / O) across connected peers
 * so both clients agree without a separate central database lock.
 */
export function resolveSeatAssignments(
  participants: readonly OnlineParticipant[],
  localClientId: string,
): SeatAssignment {
  const sorted = [...participants].sort((a, b) => {
    if (a.rolePreference !== b.rolePreference) {
      return a.rolePreference === 'host' ? -1 : 1;
    }
    if (a.joinedAt !== b.joinedAt) {
      return a.joinedAt - b.joinedAt;
    }
    return a.clientId.localeCompare(b.clientId);
  });

  const host = sorted[0] ?? null;
  const guest = sorted[1] ?? null;

  let localSeat: PlayerRole | null = null;
  if (host?.clientId === localClientId) {
    localSeat = 'player1';
  } else if (guest?.clientId === localClientId) {
    localSeat = 'player2';
  }

  const isRoomFull = sorted.length >= 2 && localSeat === null;

  return { host, guest, localSeat, isRoomFull };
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

/** Validates an incoming broadcast move payload from unknown. */
export function parseBroadcastMove(payload: unknown): OnlineMoveMessage | null {
  if (!isRecord(payload)) {
    return null;
  }

  if (
    typeof payload.clientId !== 'string' ||
    !payload.clientId.trim() ||
    typeof payload.roundSeq !== 'number' ||
    !Number.isSafeInteger(payload.roundSeq) ||
    payload.roundSeq < 1 ||
    typeof payload.moveNumber !== 'number' ||
    !Number.isSafeInteger(payload.moveNumber) ||
    payload.moveNumber < 1 ||
    payload.moveNumber > 9 ||
    typeof payload.cellIndex !== 'number' ||
    !Number.isSafeInteger(payload.cellIndex) ||
    payload.cellIndex < 0 ||
    payload.cellIndex > 8 ||
    (payload.mark !== 'X' && payload.mark !== 'O') ||
    typeof payload.playerName !== 'string' ||
    typeof payload.playedAt !== 'string' ||
    typeof payload.matchId !== 'string' ||
    !payload.matchId.trim()
  ) {
    return null;
  }

  const fallbackColor = payload.mark === 'X' ? DEFAULT_PLAYER1_COLOR : DEFAULT_PLAYER2_COLOR;

  return {
    clientId: payload.clientId,
    roundSeq: payload.roundSeq,
    moveNumber: payload.moveNumber,
    cellIndex: payload.cellIndex,
    mark: payload.mark,
    playerName: payload.playerName.slice(0, PLAYER_NAME_MAX_LENGTH),
    playerColor: normalizeHexColor(payload.playerColor, fallbackColor),
    playedAt: payload.playedAt,
    matchId: payload.matchId,
  };
}

/** Validates an incoming broadcast new-round payload from unknown. */
export function parseBroadcastNewRound(payload: unknown): OnlineNewRoundMessage | null {
  if (!isRecord(payload)) {
    return null;
  }
  if (
    typeof payload.clientId !== 'string' ||
    !payload.clientId.trim() ||
    typeof payload.nextRoundSeq !== 'number' ||
    !Number.isSafeInteger(payload.nextRoundSeq) ||
    payload.nextRoundSeq < 2 ||
    (payload.startingMark !== 'X' && payload.startingMark !== 'O')
  ) {
    return null;
  }
  return {
    clientId: payload.clientId,
    nextRoundSeq: payload.nextRoundSeq,
    startingMark: payload.startingMark,
  };
}

/** Validates an incoming player profile update payload from unknown. */
export function parseBroadcastProfile(payload: unknown): OnlineProfileMessage | null {
  if (!isRecord(payload)) {
    return null;
  }
  if (typeof payload.clientId !== 'string' || !payload.clientId.trim()) {
    return null;
  }
  return {
    clientId: payload.clientId,
    name: typeof payload.name === 'string' ? payload.name.slice(0, PLAYER_NAME_MAX_LENGTH) : '',
    color: normalizeHexColor(payload.color, DEFAULT_PLAYER2_COLOR),
  };
}

/** Validates an incoming snapshot request payload from unknown. */
export function parseBroadcastSnapshotRequest(
  payload: unknown,
): OnlineSnapshotRequestMessage | null {
  if (!isRecord(payload)) {
    return null;
  }
  if (typeof payload.clientId !== 'string' || !payload.clientId.trim()) {
    return null;
  }
  return { clientId: payload.clientId };
}

/** Validates an incoming host room state snapshot from unknown. */
export function parseBroadcastSnapshot(payload: unknown): OnlineSnapshotMessage | null {
  if (!isRecord(payload)) {
    return null;
  }
  if (
    typeof payload.clientId !== 'string' ||
    !payload.clientId.trim() ||
    typeof payload.roundSeq !== 'number' ||
    !Number.isSafeInteger(payload.roundSeq) ||
    payload.roundSeq < 1 ||
    (payload.startingMark !== 'X' && payload.startingMark !== 'O') ||
    !isValidBoardArray(payload.board) ||
    !Array.isArray(payload.moveLog) ||
    payload.moveLog.length > 9
  ) {
    return null;
  }

  const startingMark: PlayerMark = payload.startingMark;
  const parsedMoves: MoveRecord[] = [];
  for (let index = 0; index < payload.moveLog.length; index += 1) {
    const rawMove = payload.moveLog[index];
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

    parsedMoves.push({
      id:
        typeof rawMove.id === 'number' && Number.isSafeInteger(rawMove.id) ? rawMove.id : index + 1,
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

  return {
    clientId: payload.clientId,
    roundSeq: payload.roundSeq,
    startingMark,
    board: payload.board.map(parseCellValue),
    moveLog: parsedMoves,
  };
}
