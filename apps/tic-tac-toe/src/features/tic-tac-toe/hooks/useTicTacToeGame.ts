import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  defaultSupabaseRoomTransport,
  type OnlineLobbyConnection,
  type OnlineRoomConnection,
  type OnlineRoomTransport,
} from '../api/supabase-realtime';
import {
  BOT_MOVE_DELAY_MS,
  DEFAULT_BOT_COLOR,
  DEFAULT_PLAYER1_COLOR,
  DEFAULT_PLAYER2_COLOR,
  MAX_MATCH_HISTORY_ITEMS,
  ONLINE_HOST_RECONNECT_GRACE_MS,
  ONLINE_HOST_SNAPSHOT_TIMEOUT_MS,
  PLAYER_NAME_MAX_LENGTH,
} from '../constants/game-config';
import type {
  BoardState,
  BotDifficulty,
  GameMode,
  GameStatus,
  MatchRecord,
  MoveRecord,
  OnlineConnectionErrorCode,
  OnlineConnectionStatus,
  OnlineLobbyRoom,
  OnlineLobbyStatus,
  OnlineParticipant,
  OnlineRolePreference,
  OnlineRoomState,
  OnlineRoomVisibility,
  PendingGuestResult,
  PersistedOnlineRoomSession,
  PersistedTicTacToeState,
  PlayerConfig,
  PlayerMark,
  PlayerRole,
  WinResult,
} from '../types/tic-tac-toe.types';
import { chooseBotMove } from '../utils/bot-ai';
import {
  createEmptyBoard,
  evaluateBoard,
  getCellPosition,
  getTurnMark,
  normalizeHexColor,
} from '../utils/game-engine';
import {
  extractRoomCode,
  generateOpaqueClientId,
  generateRoomCode,
  normalizeRoomCode,
  type OnlineMoveMessage,
  type OnlineProfileMessage,
  type OnlineSnapshotMessage,
  pickRandomStartingMark,
  resolveSeatAssignments,
} from '../utils/online-protocol';
import { getMoveSoundEvent, playGameEffectSound } from '../utils/sound-effects';
import {
  clearOnlineRoomSession,
  loadOnlineRoomSession,
  loadTicTacToeState,
  saveOnlineRoomSession,
  saveTicTacToeState,
} from '../utils/storage';

export interface PlayerDisplayDefaults {
  player1Name: string;
  player2Name: string;
  botName: string;
}

export interface UseTicTacToeOptions {
  initialRoomCode?: string | null;
  onRoomCodeChange?: (roomCode: string | null) => void;
  transport?: OnlineRoomTransport;
}

interface InternalOnlineState {
  roomCode: string | null;
  invitedRoomCode: string | null;
  rolePreference: OnlineRolePreference;
  visibility: OnlineRoomVisibility;
  joinNonce: number;
  status: OnlineConnectionStatus;
  errorCode: OnlineConnectionErrorCode | null;
  localSeat: PlayerRole | null;
  hostParticipant: OnlineParticipant | null;
  guestParticipant: OnlineParticipant | null;
  awaitingHostSnapshot: boolean;
  roundSeq: number;
  startingMark: PlayerMark;
}

interface InternalGameState extends PersistedTicTacToeState {
  board: BoardState;
  moveLog: readonly MoveRecord[];
  lastMove: { index: number; nonce: number } | null;
  moveNonce: number;
  roundResetNonce: number;
  pendingGuestResult: PendingGuestResult | null;
  online: InternalOnlineState;
}

type GameAction =
  | {
      type: 'APPLY_MOVE';
      index: number;
      defaults: PlayerDisplayDefaults;
      playedAt: string;
      matchId: string;
    }
  | {
      type: 'APPLY_ONLINE_MOVE';
      move: OnlineMoveMessage;
      defaults: PlayerDisplayDefaults;
    }
  | { type: 'SET_MODE'; mode: GameMode }
  | { type: 'SET_DIFFICULTY'; difficulty: BotDifficulty }
  | { type: 'SET_PLAYER_NAME'; role: PlayerRole; name: string }
  | { type: 'SET_PLAYER_COLOR'; role: PlayerRole; color: string }
  | { type: 'TOGGLE_SOUND' }
  | { type: 'UNDO_MOVE' }
  | { type: 'REWIND_TO_MOVE'; moveNumber: number }
  | { type: 'NEW_ROUND' }
  | { type: 'START_ONLINE_NEW_ROUND'; nextRoundSeq: number; startingMark: PlayerMark }
  | {
      type: 'SYNC_ONLINE_NEW_ROUND';
      nextRoundSeq: number;
      startingMark: PlayerMark;
      fromHost: boolean;
    }
  | { type: 'CLEAR_HISTORY' }
  | {
      type: 'ONLINE_CONNECTING';
      roomCode: string;
      rolePreference: OnlineRolePreference;
      startingMark?: PlayerMark;
      visibility?: OnlineRoomVisibility;
    }
  | { type: 'ONLINE_SET_INVITE'; invitedRoomCode: string | null }
  | { type: 'ONLINE_SET_VISIBILITY'; visibility: OnlineRoomVisibility }
  | { type: 'ONLINE_SUBSCRIBED'; rolePreference: OnlineRolePreference }
  | {
      type: 'ONLINE_PRESENCE_UPDATED';
      host: OnlineParticipant | null;
      guest: OnlineParticipant | null;
      localSeat: PlayerRole | null;
    }
  | { type: 'ONLINE_OPPONENT_PROFILE'; profile: OnlineProfileMessage }
  | { type: 'ONLINE_SYNC_SNAPSHOT'; snapshot: OnlineSnapshotMessage; joinNonce: number }
  | { type: 'ONLINE_SNAPSHOT_TIMEOUT'; joinNonce: number; hostClientId: string }
  | { type: 'ONLINE_ERROR'; errorCode: OnlineConnectionErrorCode }
  | { type: 'ONLINE_CLEAR_ERROR' }
  | { type: 'ONLINE_RECONNECT' }
  | { type: 'ONLINE_LEAVE' };

function resolvePlayerName(rawName: string, fallback: string): string {
  const trimmed = rawName.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function getActivePlayers(
  state: Pick<InternalGameState, 'mode' | 'player1' | 'player2' | 'bot' | 'online'>,
  defaults: PlayerDisplayDefaults,
): {
  player1: { name: string; color: string };
  player2: { name: string; color: string };
} {
  if (state.mode === 'online') {
    const localSeat = state.online.localSeat;
    const hostParticipant = state.online.hostParticipant;
    const guestParticipant = state.online.guestParticipant;

    if (localSeat === 'player2') {
      return {
        player1: hostParticipant
          ? {
              name: resolvePlayerName(hostParticipant.name, defaults.player1Name),
              color: hostParticipant.color,
            }
          : {
              name: defaults.player1Name,
              color: DEFAULT_PLAYER1_COLOR,
            },
        player2: {
          name: resolvePlayerName(state.player1.name, defaults.player2Name),
          color: state.player1.color,
        },
      };
    }

    if (localSeat === 'player1') {
      return {
        player1: {
          name: resolvePlayerName(state.player1.name, defaults.player1Name),
          color: state.player1.color,
        },
        player2: guestParticipant
          ? {
              name: resolvePlayerName(guestParticipant.name, defaults.player2Name),
              color: guestParticipant.color,
            }
          : {
              name: defaults.player2Name,
              color: DEFAULT_PLAYER2_COLOR,
            },
      };
    }

    return {
      player1: {
        name: resolvePlayerName(state.player1.name, defaults.player1Name),
        color: state.player1.color,
      },
      player2: {
        name: defaults.player2Name,
        color: DEFAULT_PLAYER2_COLOR,
      },
    };
  }

  return {
    player1: {
      name: resolvePlayerName(state.player1.name, defaults.player1Name),
      color: state.player1.color,
    },
    player2:
      state.mode === 'single'
        ? {
            name: resolvePlayerName(state.bot.name, defaults.botName),
            color: state.bot.color,
          }
        : {
            name: resolvePlayerName(state.player2.name, defaults.player2Name),
            color: state.player2.color,
          },
  };
}

function createInitialOnlineState(
  roomCode: string | null,
  rolePreference: OnlineRolePreference = 'host',
  joinNonce = 0,
  invitedRoomCode: string | null = null,
  startingMark: PlayerMark = 'X',
  visibility: OnlineRoomVisibility = 'public',
): InternalOnlineState {
  return {
    roomCode,
    invitedRoomCode,
    rolePreference,
    visibility,
    joinNonce,
    status: roomCode ? 'connecting' : 'idle',
    errorCode: null,
    localSeat: null,
    hostParticipant: null,
    guestParticipant: null,
    awaitingHostSnapshot: false,
    roundSeq: 1,
    startingMark,
  };
}

const activeClientIds = new Set<string>();

interface InitialStateSeed {
  initialRoomCode: string | null;
  resumedSession: PersistedOnlineRoomSession | null;
}

function createInitialState({
  initialRoomCode,
  resumedSession,
}: InitialStateSeed): InternalGameState {
  const persisted = loadTicTacToeState();
  if (resumedSession !== null) {
    const lastMoveRecord = resumedSession.moveLog[resumedSession.moveLog.length - 1];
    const moveNonce = resumedSession.moveLog.reduce(
      (highest, move) => Math.max(highest, move.id),
      0,
    );
    return {
      ...persisted,
      mode: 'online',
      matchHistory: resumedSession.matchHistory,
      board: resumedSession.board,
      moveLog: resumedSession.moveLog,
      lastMove: lastMoveRecord
        ? { index: lastMoveRecord.cellIndex, nonce: lastMoveRecord.id }
        : null,
      moveNonce,
      roundResetNonce: 0,
      pendingGuestResult: resumedSession.pendingGuestResult ?? null,
      online: {
        ...createInitialOnlineState(
          resumedSession.roomCode,
          resumedSession.rolePreference,
          1,
          null,
          resumedSession.startingMark,
          resumedSession.visibility ?? 'public',
        ),
        localSeat: resumedSession.rolePreference === 'host' ? 'player1' : 'player2',
        awaitingHostSnapshot: resumedSession.rolePreference === 'guest',
        roundSeq: resumedSession.roundSeq,
      },
    };
  }

  const initialMode: GameMode =
    initialRoomCode !== null ? 'online' : persisted.mode === 'single' ? 'single' : 'online';

  return {
    ...persisted,
    mode: initialMode,
    matchHistory: [],
    board: createEmptyBoard(),
    moveLog: [],
    lastMove: null,
    moveNonce: 0,
    roundResetNonce: 0,
    pendingGuestResult: null,
    online: createInitialOnlineState(null, initialRoomCode ? 'guest' : 'host', 0, initialRoomCode),
  };
}

function resetBoardFields(state: InternalGameState): InternalGameState {
  return {
    ...state,
    board: createEmptyBoard(),
    moveLog: [],
    lastMove: null,
    pendingGuestResult: null,
  };
}

function appendMoveToState(
  state: InternalGameState,
  params: {
    index: number;
    mark: PlayerMark;
    defaults: PlayerDisplayDefaults;
    playedAt: string;
    matchId: string;
    roundSeq?: number;
    startingMark?: PlayerMark;
  },
): InternalGameState {
  const { index, mark, defaults, playedAt, matchId, roundSeq, startingMark } = params;
  const playerRole: PlayerRole = mark === 'X' ? 'player1' : 'player2';
  const activePlayers = getActivePlayers(state, defaults);
  const actor = playerRole === 'player1' ? activePlayers.player1 : activePlayers.player2;
  const position = getCellPosition(index);

  const nextBoard = [...state.board];
  nextBoard[index] = mark;

  const nextNonce = state.moveNonce + 1;
  const moveNumber = state.moveLog.length + 1;
  const nextMove: MoveRecord = {
    id: nextNonce,
    moveNumber,
    mark,
    playerRole,
    playerName: actor.name,
    playerColor: actor.color,
    cellIndex: index,
    cellCode: position.code,
    boardAfter: nextBoard,
  };

  const nextMoveLog = [...state.moveLog, nextMove];
  const nextEval = evaluateBoard(nextBoard);
  let nextMatchHistory = state.matchHistory;
  let pendingGuestResult = state.pendingGuestResult;

  if (nextEval.status !== 'playing') {
    const winnerRole: PlayerRole | 'draw' =
      nextEval.winResult === null
        ? 'draw'
        : nextEval.winResult.winner === 'X'
          ? 'player1'
          : 'player2';
    const winnerMark = nextEval.winResult?.winner ?? null;
    const winnerName =
      winnerRole === 'draw'
        ? null
        : winnerRole === 'player1'
          ? activePlayers.player1.name
          : activePlayers.player2.name;

    const nextGameNumber = (state.matchHistory[0]?.gameNumber ?? 0) + 1;
    const newRecord: MatchRecord = {
      id: matchId,
      gameNumber: nextGameNumber,
      mode: state.mode,
      difficulty: state.mode === 'single' ? state.difficulty : null,
      player1Name: activePlayers.player1.name,
      player1Color: activePlayers.player1.color,
      player2Name: activePlayers.player2.name,
      player2Color: activePlayers.player2.color,
      winnerRole,
      winnerMark,
      winnerName,
      totalMoves: nextMoveLog.length,
      playedAt,
    };

    nextMatchHistory = [newRecord, ...state.matchHistory].slice(0, MAX_MATCH_HISTORY_ITEMS);
    if (state.mode === 'online' && state.online.localSeat === 'player2' && mark === 'O') {
      const evictedMatch = state.matchHistory[MAX_MATCH_HISTORY_ITEMS - 1];
      pendingGuestResult = { matchId, ...(evictedMatch ? { evictedMatch } : {}) };
    }
  }

  return {
    ...state,
    board: nextBoard,
    moveLog: nextMoveLog,
    lastMove: { index, nonce: nextNonce },
    moveNonce: nextNonce,
    matchHistory: nextMatchHistory,
    pendingGuestResult,
    online:
      roundSeq || startingMark
        ? {
            ...state.online,
            ...(roundSeq ? { roundSeq } : {}),
            ...(startingMark ? { startingMark } : {}),
          }
        : state.online,
  };
}

function canApplyOnlineMove(state: InternalGameState, move: OnlineMoveMessage): boolean {
  if (state.mode !== 'online') {
    return false;
  }
  if (move.cellIndex < 0 || move.cellIndex > 8 || state.board[move.cellIndex] !== null) {
    return false;
  }
  if (evaluateBoard(state.board).status !== 'playing') {
    return false;
  }
  const expectedMoveNumber = state.moveLog.length + 1;
  if (move.moveNumber !== expectedMoveNumber) {
    return false;
  }
  if (move.roundSeq === state.online.roundSeq) {
    const expectedMark = getTurnMark(state.moveLog.length, state.online.startingMark);
    return move.mark === expectedMark;
  }
  return (
    state.moveLog.length === 0 && move.moveNumber === 1 && move.roundSeq > state.online.roundSeq
  );
}

function matchesMovePrefix(prefix: readonly MoveRecord[], moves: readonly MoveRecord[]): boolean {
  return prefix.every(
    (move, index) => moves[index]?.cellIndex === move.cellIndex && moves[index].mark === move.mark,
  );
}

function gameReducer(state: InternalGameState, action: GameAction): InternalGameState {
  switch (action.type) {
    case 'APPLY_MOVE': {
      const { index, defaults, playedAt, matchId } = action;
      if (index < 0 || index > 8 || state.board[index] !== null) {
        return state;
      }
      if (evaluateBoard(state.board).status !== 'playing') {
        return state;
      }

      const mark: PlayerMark = getTurnMark(state.moveLog.length);
      return appendMoveToState(state, { index, mark, defaults, playedAt, matchId });
    }

    case 'APPLY_ONLINE_MOVE': {
      const { move, defaults } = action;
      if (!canApplyOnlineMove(state, move)) {
        return state;
      }
      return appendMoveToState(state, {
        index: move.cellIndex,
        mark: move.mark,
        defaults,
        playedAt: move.playedAt,
        matchId: move.matchId,
        roundSeq: move.roundSeq,
        startingMark: move.roundSeq > state.online.roundSeq ? move.mark : undefined,
      });
    }

    case 'SET_MODE': {
      if (action.mode !== 'single' && action.mode !== 'online') {
        return state;
      }
      if (action.mode === state.mode) {
        return state;
      }
      return {
        ...resetBoardFields(state),
        mode: action.mode,
        roundResetNonce: 0,
        matchHistory: [],
        online: createInitialOnlineState(
          null,
          'host',
          state.online.joinNonce,
          null,
          'X',
          state.online.visibility,
        ),
      };
    }

    case 'SET_DIFFICULTY': {
      if (action.difficulty === state.difficulty) {
        return state;
      }
      return resetBoardFields({ ...state, difficulty: action.difficulty });
    }

    case 'SET_PLAYER_NAME': {
      const nextName = action.name.slice(0, PLAYER_NAME_MAX_LENGTH);
      if (state.mode === 'online' || action.role === 'player1') {
        return { ...state, player1: { ...state.player1, name: nextName } };
      }
      if (state.mode === 'single') {
        return { ...state, bot: { ...state.bot, name: nextName } };
      }
      return { ...state, player2: { ...state.player2, name: nextName } };
    }

    case 'SET_PLAYER_COLOR': {
      if (state.mode === 'online' || action.role === 'player1') {
        const nextColor = normalizeHexColor(action.color, DEFAULT_PLAYER1_COLOR);
        return { ...state, player1: { ...state.player1, color: nextColor } };
      }
      if (state.mode === 'single') {
        const nextColor = normalizeHexColor(action.color, DEFAULT_BOT_COLOR);
        return { ...state, bot: { ...state.bot, color: nextColor } };
      }
      const nextColor = normalizeHexColor(action.color, DEFAULT_PLAYER2_COLOR);
      return { ...state, player2: { ...state.player2, color: nextColor } };
    }

    case 'TOGGLE_SOUND': {
      return { ...state, soundEnabled: !state.soundEnabled };
    }

    case 'UNDO_MOVE': {
      if (state.mode === 'online' || state.moveLog.length === 0) {
        return state;
      }
      if (evaluateBoard(state.board).status !== 'playing') {
        return state;
      }

      const stepsBack =
        state.mode === 'single' &&
        getTurnMark(state.moveLog.length) === 'X' &&
        state.moveLog.length >= 2
          ? 2
          : 1;
      const targetCount = Math.max(0, state.moveLog.length - stepsBack);
      const nextMoveLog = state.moveLog.slice(0, targetCount);
      const lastRemaining = nextMoveLog[nextMoveLog.length - 1];

      return {
        ...state,
        board: lastRemaining ? lastRemaining.boardAfter : createEmptyBoard(),
        moveLog: nextMoveLog,
        lastMove: lastRemaining
          ? { index: lastRemaining.cellIndex, nonce: lastRemaining.id }
          : null,
      };
    }

    case 'REWIND_TO_MOVE': {
      if (state.mode === 'online') {
        return state;
      }
      if (evaluateBoard(state.board).status !== 'playing') {
        return state;
      }
      if (action.moveNumber < 0 || action.moveNumber >= state.moveLog.length) {
        return state;
      }
      const nextMoveLog = state.moveLog.slice(0, action.moveNumber);
      const lastRemaining = nextMoveLog[nextMoveLog.length - 1];

      return {
        ...state,
        board: lastRemaining ? lastRemaining.boardAfter : createEmptyBoard(),
        moveLog: nextMoveLog,
        lastMove: lastRemaining
          ? { index: lastRemaining.cellIndex, nonce: lastRemaining.id }
          : null,
      };
    }

    case 'NEW_ROUND': {
      return {
        ...resetBoardFields(state),
        roundResetNonce: state.roundResetNonce + 1,
      };
    }

    case 'START_ONLINE_NEW_ROUND': {
      return {
        ...resetBoardFields(state),
        roundResetNonce: state.roundResetNonce + 1,
        online: {
          ...state.online,
          roundSeq: action.nextRoundSeq,
          startingMark: action.startingMark,
        },
      };
    }

    case 'SYNC_ONLINE_NEW_ROUND': {
      const isHostTieBreak =
        action.nextRoundSeq === state.online.roundSeq &&
        state.moveLog.length === 0 &&
        state.online.localSeat === 'player2' &&
        action.fromHost &&
        action.startingMark !== state.online.startingMark;

      if (
        action.nextRoundSeq < state.online.roundSeq ||
        (action.nextRoundSeq === state.online.roundSeq && !isHostTieBreak)
      ) {
        return state;
      }
      return {
        ...resetBoardFields(state),
        roundResetNonce:
          action.nextRoundSeq > state.online.roundSeq
            ? state.roundResetNonce + 1
            : state.roundResetNonce,
        online: {
          ...state.online,
          roundSeq: action.nextRoundSeq,
          startingMark: action.startingMark,
        },
      };
    }

    case 'CLEAR_HISTORY': {
      return { ...state, matchHistory: [], pendingGuestResult: null };
    }

    case 'ONLINE_CONNECTING': {
      return {
        ...resetBoardFields(state),
        roundResetNonce: 0,
        mode: 'online',
        matchHistory: [],
        online: createInitialOnlineState(
          action.roomCode,
          action.rolePreference,
          state.online.joinNonce + 1,
          null,
          action.startingMark ?? 'X',
          action.visibility ?? state.online.visibility,
        ),
      };
    }

    case 'ONLINE_SET_INVITE': {
      return {
        ...state,
        mode: 'online',
        online: {
          ...state.online,
          invitedRoomCode: action.invitedRoomCode,
          rolePreference: action.invitedRoomCode ? 'guest' : 'host',
          errorCode: null,
        },
      };
    }

    case 'ONLINE_SET_VISIBILITY': {
      if (action.visibility === state.online.visibility) {
        return state;
      }
      return {
        ...state,
        online: {
          ...state.online,
          visibility: action.visibility,
        },
      };
    }

    case 'ONLINE_SUBSCRIBED': {
      if (state.mode !== 'online' || state.online.roomCode === null) {
        return state;
      }
      if (action.rolePreference === 'guest') {
        const hasBoth =
          state.online.hostParticipant !== null && state.online.guestParticipant !== null;
        return {
          ...state,
          online: {
            ...state.online,
            status: hasBoth && !state.online.awaitingHostSnapshot ? 'connected' : 'connecting',
            errorCode: null,
          },
        };
      }
      const nextStatus: OnlineConnectionStatus =
        state.online.hostParticipant && state.online.guestParticipant ? 'connected' : 'waiting';
      return {
        ...state,
        online: {
          ...state.online,
          status: nextStatus,
          errorCode: null,
          localSeat: state.online.localSeat ?? 'player1',
        },
      };
    }

    case 'ONLINE_PRESENCE_UPDATED': {
      if (state.mode !== 'online' || state.online.roomCode === null) {
        return state;
      }
      const hasOpponent = action.host !== null && action.guest !== null;
      const status = state.online.awaitingHostSnapshot
        ? 'connecting'
        : hasOpponent
          ? 'connected'
          : 'waiting';
      const resolvedSeat =
        action.localSeat ??
        (action.host === null && action.guest === null ? state.online.localSeat : null);
      const syncedStartingMark =
        resolvedSeat === 'player2' &&
        state.online.roundSeq === 1 &&
        state.moveLog.length === 0 &&
        action.host?.startingMark
          ? action.host.startingMark
          : state.online.startingMark;
      return {
        ...state,
        online: {
          ...state.online,
          status,
          errorCode: null,
          hostParticipant: action.host,
          guestParticipant: action.guest,
          localSeat: resolvedSeat,
          startingMark: syncedStartingMark,
        },
      };
    }

    case 'ONLINE_OPPONENT_PROFILE': {
      if (state.mode !== 'online') {
        return state;
      }
      const { profile } = action;
      const updateParticipant = (
        participant: OnlineParticipant | null,
      ): OnlineParticipant | null =>
        participant && participant.clientId === profile.clientId
          ? {
              ...participant,
              name: profile.name,
              color: profile.color,
            }
          : participant;

      return {
        ...state,
        online: {
          ...state.online,
          hostParticipant: updateParticipant(state.online.hostParticipant),
          guestParticipant: updateParticipant(state.online.guestParticipant),
        },
      };
    }

    case 'ONLINE_SYNC_SNAPSHOT': {
      const { snapshot, joinNonce } = action;
      const { online } = state;
      if (
        state.mode !== 'online' ||
        online.status === 'error' ||
        online.localSeat !== 'player2' ||
        online.hostParticipant?.clientId !== snapshot.clientId ||
        online.guestParticipant === null ||
        online.joinNonce !== joinNonce ||
        snapshot.roundSeq < online.roundSeq
      ) {
        return state;
      }

      const isSameRound = snapshot.roundSeq === online.roundSeq;
      const isSameRoundEmptyStartingMarkSync =
        isSameRound &&
        state.moveLog.length === 0 &&
        snapshot.moveLog.length === 0 &&
        snapshot.startingMark !== online.startingMark;
      const matchingRound = isSameRound && snapshot.startingMark === online.startingMark;
      const confirmsLocalBoard =
        online.awaitingHostSnapshot &&
        matchingRound &&
        snapshot.moveLog.length === state.moveLog.length &&
        matchesMovePrefix(snapshot.moveLog, state.moveLog) &&
        snapshot.board.every((cell, index) => cell === state.board[index]);
      const lastLocalMove = state.moveLog[state.moveLog.length - 1];
      const restoresHostBoard =
        online.awaitingHostSnapshot &&
        matchingRound &&
        lastLocalMove?.mark === 'O' &&
        snapshot.moveLog.length === state.moveLog.length - 1 &&
        matchesMovePrefix(snapshot.moveLog, state.moveLog) &&
        snapshot.board.every((cell, index) =>
          index === lastLocalMove.cellIndex ? cell === null : cell === state.board[index],
        );
      const advancesRound = !isSameRound || snapshot.moveLog.length > state.moveLog.length;

      if (
        !advancesRound &&
        !isSameRoundEmptyStartingMarkSync &&
        !confirmsLocalBoard &&
        !restoresHostBoard
      ) {
        return state;
      }

      let nextNonce = state.moveNonce;
      let moveLog = state.moveLog;
      if (restoresHostBoard) {
        moveLog = state.moveLog.slice(0, -1);
      } else if (advancesRound) {
        moveLog = snapshot.moveLog.map((move) => ({ ...move, id: ++nextNonce }));
      }
      const lastSynced = moveLog[moveLog.length - 1];

      let matchHistory = state.matchHistory;
      const pendingResult = state.pendingGuestResult;
      if (restoresHostBoard && pendingResult && pendingResult.matchId === matchHistory[0]?.id) {
        matchHistory = matchHistory.slice(1);
        if (pendingResult.evictedMatch) {
          matchHistory = [...matchHistory, pendingResult.evictedMatch];
        }
      }

      return {
        ...state,
        board: confirmsLocalBoard ? state.board : snapshot.board,
        moveLog,
        lastMove: lastSynced ? { index: lastSynced.cellIndex, nonce: lastSynced.id } : null,
        moveNonce: nextNonce,
        matchHistory,
        pendingGuestResult: null,
        online: {
          ...online,
          status: online.awaitingHostSnapshot ? 'connected' : online.status,
          awaitingHostSnapshot: false,
          roundSeq: snapshot.roundSeq,
          startingMark: snapshot.startingMark,
        },
      };
    }

    case 'ONLINE_SNAPSHOT_TIMEOUT':
      if (
        !state.online.awaitingHostSnapshot ||
        state.online.status !== 'connecting' ||
        state.online.joinNonce !== action.joinNonce ||
        state.online.hostParticipant?.clientId !== action.hostClientId
      ) {
        return state;
      }
      return gameReducer(state, { type: 'ONLINE_ERROR', errorCode: 'timed_out' });

    case 'ONLINE_ERROR': {
      return {
        ...state,
        online: {
          ...state.online,
          status: 'error',
          errorCode: action.errorCode,
        },
      };
    }

    case 'ONLINE_RECONNECT': {
      if (state.mode !== 'online' || state.online.roomCode === null) {
        return state;
      }
      return {
        ...state,
        online: {
          ...state.online,
          joinNonce: state.online.joinNonce + 1,
          status: 'connecting',
          errorCode: null,
          localSeat: null,
          hostParticipant: null,
          guestParticipant: null,
          awaitingHostSnapshot: state.online.rolePreference === 'guest',
        },
      };
    }

    case 'ONLINE_CLEAR_ERROR': {
      if (state.online.roomCode !== null) {
        return {
          ...resetBoardFields(state),
          roundResetNonce: 0,
          online: createInitialOnlineState(
            null,
            'host',
            state.online.joinNonce,
            null,
            'X',
            state.online.visibility,
          ),
        };
      }
      return {
        ...state,
        online: {
          ...state.online,
          status: 'idle',
          errorCode: null,
        },
      };
    }

    case 'ONLINE_LEAVE': {
      return {
        ...resetBoardFields(state),
        roundResetNonce: 0,
        matchHistory: [],
        online: createInitialOnlineState(
          null,
          'host',
          state.online.joinNonce,
          null,
          'X',
          state.online.visibility,
        ),
      };
    }

    default:
      return state;
  }
}

export interface TicTacToeGameController {
  mode: GameMode;
  difficulty: BotDifficulty;
  soundEnabled: boolean;
  player1Config: PlayerConfig;
  player2Config: PlayerConfig;
  player1DisplayName: string;
  player2DisplayName: string;
  board: BoardState;
  moveLog: readonly MoveRecord[];
  lastMove: { index: number; nonce: number } | null;
  roundResetNonce: number;
  status: GameStatus;
  winResult: WinResult | null;
  currentTurn: PlayerMark;
  isBotTurn: boolean;
  canUndo: boolean;
  matchHistory: readonly MatchRecord[];
  scoreboard: {
    player1Wins: number;
    player2Wins: number;
    draws: number;
    totalMatches: number;
  };
  highlightedCellIndex: number | null;
  online: OnlineRoomState;
  availableRooms: readonly OnlineLobbyRoom[];
  lobbyStatus: OnlineLobbyStatus;
  isOnlineConfigured: boolean;
  isOnlineWaitingForTurn: boolean;
  canStartNewRound: boolean;
  setHighlightedCellIndex: (index: number | null) => void;
  selectTile: (index: number) => void;
  setMode: (mode: GameMode) => void;
  setDifficulty: (difficulty: BotDifficulty) => void;
  setPlayerName: (role: PlayerRole, name: string) => void;
  setPlayerColor: (role: PlayerRole, color: string) => void;
  toggleSound: () => void;
  undoMove: () => void;
  rewindToMove: (moveNumber: number) => void;
  startNewRound: () => void;
  clearMatchHistory: () => void;
  createOnlineRoom: (visibility?: OnlineRoomVisibility) => string | null;
  joinOnlineRoom: (rawCode: string) => boolean;
  setOnlineRoomVisibility: (visibility: OnlineRoomVisibility) => void;
  reconnectOnlineRoom: () => boolean;
  leaveOnlineRoom: () => void;
  clearOnlineError: () => void;
}

function createMatchId(nonce: number): string {
  return `match-${Date.now()}-${nonce}`;
}

/** Coordinates local AI, same-device multiplayer, and Supabase Realtime online rooms. */
export function useTicTacToeGame(
  defaults: PlayerDisplayDefaults,
  options: UseTicTacToeOptions = {},
): TicTacToeGameController {
  const { player1Name, player2Name, botName } = defaults;
  const resolvedDefaults = useMemo(
    () => ({ player1Name, player2Name, botName }),
    [player1Name, player2Name, botName],
  );
  const transport = options.transport ?? defaultSupabaseRoomTransport;
  const onRoomCodeChange = options.onRoomCodeChange;
  const initialNormalizedRoom = useMemo(
    () => normalizeRoomCode(options.initialRoomCode),
    [options.initialRoomCode],
  );

  const [sessionBootstrap] = useState(() => {
    const savedSession = loadOnlineRoomSession();
    const canResume =
      initialNormalizedRoom !== null &&
      savedSession !== null &&
      savedSession.roomCode === initialNormalizedRoom &&
      !activeClientIds.has(savedSession.clientId);
    return {
      clientId: canResume ? savedSession.clientId : generateOpaqueClientId(),
      resumedSession: canResume ? savedSession : null,
    };
  });
  const localClientId = sessionBootstrap.clientId;
  const [state, dispatch] = useReducer(
    gameReducer,
    {
      initialRoomCode: initialNormalizedRoom,
      resumedSession: sessionBootstrap.resumedSession,
    },
    createInitialState,
  );
  const [highlightedCellIndex, setHighlightedCellIndex] = useState<number | null>(null);
  const [rawAvailableRooms, setRawAvailableRooms] = useState<readonly OnlineLobbyRoom[]>([]);
  const [rawLobbyStatus, setRawLobbyStatus] = useState<OnlineLobbyStatus>('idle');
  const [lobbyReconnectNonce, setLobbyReconnectNonce] = useState(0);
  const lobbyConnectionRef = useRef<OnlineLobbyConnection | null>(null);
  const roomCreatedAtRef = useRef<{ roomCode: string | null; timestamp: number }>({
    roomCode: null,
    timestamp: 0,
  });

  useEffect(() => {
    activeClientIds.add(localClientId);
    return () => {
      activeClientIds.delete(localClientId);
    };
  }, [localClientId]);

  const connectionRef = useRef<OnlineRoomConnection | null>(null);
  const localJoinedAtRef = useRef<number | null>(null);
  const syncedProfileRef = useRef<{
    connection: OnlineRoomConnection;
    name: string;
    color: string;
  } | null>(null);
  const lastPresenceTrackAtRef = useRef(0);
  const presenceTrackTimerRef = useRef<number | null>(null);
  const prevOpponentIdRef = useRef<string | null>(null);
  const prevInitialRoomPropRef = useRef<string | null>(initialNormalizedRoom);

  const isOnlineConfigured = transport.isConfigured();
  const evaluation = evaluateBoard(state.board);
  const currentTurn = getTurnMark(
    state.moveLog.length,
    state.mode === 'online' ? state.online.startingMark : 'X',
  );
  const isBotTurn =
    state.mode === 'single' && evaluation.status === 'playing' && currentTurn === 'O';

  const activePlayers = getActivePlayers(state, resolvedDefaults);

  let player1Config: PlayerConfig = state.player1;
  let player2Config: PlayerConfig = state.mode === 'single' ? state.bot : state.player2;
  if (state.mode === 'online') {
    if (state.online.localSeat === 'player2') {
      player1Config = state.online.hostParticipant
        ? {
            name: state.online.hostParticipant.name,
            color: state.online.hostParticipant.color,
          }
        : { name: '', color: DEFAULT_PLAYER1_COLOR };
      player2Config = state.player1;
    } else if (state.online.localSeat === 'player1') {
      player1Config = state.player1;
      player2Config = state.online.guestParticipant
        ? {
            name: state.online.guestParticipant.name,
            color: state.online.guestParticipant.color,
          }
        : { name: '', color: DEFAULT_PLAYER2_COLOR };
    } else {
      player1Config = state.player1;
      player2Config = { name: '', color: DEFAULT_PLAYER2_COLOR };
    }
  }

  const opponentPresent =
    state.online.status === 'connected' &&
    state.online.hostParticipant !== null &&
    state.online.guestParticipant !== null;

  const expectedOnlineSeat: PlayerRole = currentTurn === 'X' ? 'player1' : 'player2';
  const isOnlineBoardLocked =
    state.mode === 'online' && (!opponentPresent || state.online.localSeat !== expectedOnlineSeat);
  const isOnlineWaitingForTurn =
    state.mode === 'online' &&
    evaluation.status === 'playing' &&
    opponentPresent &&
    state.online.localSeat !== expectedOnlineSeat;

  const latestRef = useRef({
    state,
    resolvedDefaults,
  });

  useEffect(() => {
    latestRef.current = {
      state,
      resolvedDefaults,
    };
  });

  // Remove active Realtime channels on pagehide (tab close/reload) and reconnect on bfcache restore.
  useEffect(() => {
    const handlePageHide = () => {
      void connectionRef.current?.disconnect({ skipUntrack: true });
      void lobbyConnectionRef.current?.disconnect({ skipUntrack: true });
    };
    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) {
        return;
      }
      if (latestRef.current.state.online.roomCode !== null) {
        dispatch({ type: 'ONLINE_RECONNECT' });
      }
      setLobbyReconnectNonce((nonce) => nonce + 1);
    };

    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  // Sync external URL ?room= changes (such as browser Back/Forward navigation) into invite state.
  useEffect(() => {
    if (initialNormalizedRoom === prevInitialRoomPropRef.current) {
      return;
    }
    prevInitialRoomPropRef.current = initialNormalizedRoom;

    const currentRoomCode = latestRef.current.state.online.roomCode;
    if (initialNormalizedRoom !== null && initialNormalizedRoom === currentRoomCode) {
      return;
    }

    if (initialNormalizedRoom !== null) {
      if (currentRoomCode !== null) {
        dispatch({ type: 'ONLINE_LEAVE' });
      }
      dispatch({ type: 'ONLINE_SET_INVITE', invitedRoomCode: initialNormalizedRoom });
    } else {
      if (currentRoomCode !== null) {
        dispatch({ type: 'ONLINE_LEAVE' });
      }
      if (latestRef.current.state.online.invitedRoomCode !== null) {
        dispatch({ type: 'ONLINE_SET_INVITE', invitedRoomCode: null });
      }
    }
  }, [initialNormalizedRoom]);

  const scoreboard = state.matchHistory.reduce(
    (acc, match) => {
      acc.totalMatches += 1;
      if (match.winnerRole === 'player1') acc.player1Wins += 1;
      else if (match.winnerRole === 'player2') acc.player2Wins += 1;
      else acc.draws += 1;
      return acc;
    },
    { player1Wins: 0, player2Wins: 0, draws: 0, totalMatches: 0 },
  );

  useEffect(() => {
    saveTicTacToeState({
      mode: state.mode,
      difficulty: state.difficulty,
      soundEnabled: state.soundEnabled,
      player1: state.player1,
      player2: state.player2,
      bot: state.bot,
      matchHistory: [],
    });
  }, [state.mode, state.difficulty, state.soundEnabled, state.player1, state.player2, state.bot]);

  // Persist the active tab's room session in sessionStorage so page reloads reconnect cleanly.
  useEffect(() => {
    if (
      state.mode === 'online' &&
      state.online.roomCode !== null &&
      state.online.status !== 'error' &&
      state.online.joinNonce > 0
    ) {
      saveOnlineRoomSession({
        roomCode: state.online.roomCode,
        rolePreference: state.online.rolePreference,
        visibility: state.online.visibility,
        clientId: localClientId,
        roundSeq: state.online.roundSeq,
        startingMark: state.online.startingMark,
        board: state.board,
        moveLog: state.moveLog,
        matchHistory: state.matchHistory,
        ...(state.pendingGuestResult ? { pendingGuestResult: state.pendingGuestResult } : {}),
      });
      return;
    }

    clearOnlineRoomSession(localClientId);
  }, [
    state.mode,
    state.online.roomCode,
    state.online.rolePreference,
    state.online.visibility,
    state.online.status,
    state.online.joinNonce,
    state.online.roundSeq,
    state.online.startingMark,
    state.board,
    state.moveLog,
    state.matchHistory,
    state.pendingGuestResult,
    localClientId,
  ]);

  const shouldBrowseLobby =
    isOnlineConfigured &&
    state.mode === 'online' &&
    state.online.roomCode === null &&
    state.online.invitedRoomCode === null &&
    typeof transport.connectLobby === 'function';

  const shouldAdvertisePublicRoom =
    isOnlineConfigured &&
    state.mode === 'online' &&
    state.online.roomCode !== null &&
    state.online.rolePreference === 'host' &&
    state.online.visibility === 'public' &&
    state.online.status === 'waiting' &&
    state.online.guestParticipant === null &&
    typeof transport.connectLobby === 'function';

  const needsLobbyConnection = shouldBrowseLobby || shouldAdvertisePublicRoom;

  // Manage shared Supabase Realtime lobby Presence channel for browsing or advertising public rooms.
  useEffect(() => {
    if (!needsLobbyConnection || !transport.connectLobby) {
      return;
    }

    let disposed = false;
    const lobbyConnection = transport.connectLobby({
      clientId: localClientId,
      handlers: {
        onRoomsSync: (rooms) => {
          if (disposed) return;
          setRawAvailableRooms(rooms);
        },
        onStatusChange: (status) => {
          if (disposed) return;
          setRawLobbyStatus(status);
        },
      },
    });
    lobbyConnectionRef.current = lobbyConnection;

    return () => {
      disposed = true;
      if (lobbyConnectionRef.current === lobbyConnection) {
        lobbyConnectionRef.current = null;
      }
      void lobbyConnection.disconnect();
    };
  }, [needsLobbyConnection, transport, localClientId, lobbyReconnectNonce]);

  // Advertise the host's public waiting room in the shared lobby and keep host profile synced.
  useEffect(() => {
    const lobbyConnection = lobbyConnectionRef.current;
    if (!lobbyConnection) {
      return;
    }
    if (!shouldAdvertisePublicRoom || state.online.roomCode === null) {
      void lobbyConnection.unadvertiseRoom();
      return;
    }

    if (roomCreatedAtRef.current.roomCode !== state.online.roomCode) {
      roomCreatedAtRef.current = {
        roomCode: state.online.roomCode,
        timestamp: Date.now(),
      };
    }

    void lobbyConnection.advertiseRoom({
      roomCode: state.online.roomCode,
      hostClientId: localClientId,
      hostName: activePlayers.player1.name,
      hostColor: activePlayers.player1.color,
      createdAt: roomCreatedAtRef.current.timestamp,
    });
  }, [
    shouldAdvertisePublicRoom,
    needsLobbyConnection,
    lobbyReconnectNonce,
    state.online.roomCode,
    activePlayers.player1.name,
    activePlayers.player1.color,
    localClientId,
  ]);

  const shouldConnectRoom =
    state.mode === 'online' &&
    state.online.roomCode !== null &&
    state.online.joinNonce > 0 &&
    state.online.status !== 'error';

  const snapshotHostId =
    state.online.awaitingHostSnapshot &&
    state.online.status === 'connecting' &&
    state.online.guestParticipant !== null
      ? state.online.hostParticipant?.clientId
      : undefined;
  const joinNonce = state.online.joinNonce;

  useEffect(() => {
    if (snapshotHostId === undefined) return;

    const timer = window.setTimeout(() => {
      dispatch({ type: 'ONLINE_SNAPSHOT_TIMEOUT', joinNonce, hostClientId: snapshotHostId });
    }, ONLINE_HOST_SNAPSHOT_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [joinNonce, snapshotHostId]);

  // Manage Supabase Realtime connection lifecycle cleanly across strict mode, errors, room switches, & unmount.
  useEffect(() => {
    const targetRoomCode = state.online.roomCode;
    const rolePreference = state.online.rolePreference;

    if (!shouldConnectRoom || !targetRoomCode) {
      if (presenceTrackTimerRef.current !== null) {
        window.clearTimeout(presenceTrackTimerRef.current);
        presenceTrackTimerRef.current = null;
      }
      prevOpponentIdRef.current = null;
      connectionRef.current = null;
      localJoinedAtRef.current = null;
      syncedProfileRef.current = null;
      lastPresenceTrackAtRef.current = 0;
      return;
    }

    if (!transport.isConfigured()) {
      dispatch({ type: 'ONLINE_ERROR', errorCode: 'missing_config' });
      return;
    }

    let disposed = false;
    let guestAdmitted = rolePreference === 'host';
    let guestVerifyTimer: number | null = null;
    let hostReconnectTimer: number | null = null;
    const clearGuestVerifyTimer = () => {
      if (guestVerifyTimer !== null) {
        window.clearTimeout(guestVerifyTimer);
        guestVerifyTimer = null;
      }
    };
    const clearHostReconnectTimer = () => {
      if (hostReconnectTimer !== null) {
        window.clearTimeout(hostReconnectTimer);
        hostReconnectTimer = null;
      }
    };
    const reportConnectionError = (errorCode: OnlineConnectionErrorCode) => {
      if (disposed) {
        return;
      }
      disposed = true;
      clearGuestVerifyTimer();
      clearHostReconnectTimer();
      dispatch({ type: 'ONLINE_ERROR', errorCode });
    };
    prevOpponentIdRef.current = null;
    const recentProfiles = new Map<string, { name: string; color: string; receivedAt: number }>();
    const applyRecentProfile = (
      participant: OnlineParticipant | null,
    ): OnlineParticipant | null => {
      if (!participant) {
        return null;
      }
      const recent = recentProfiles.get(participant.clientId);
      if (!recent) {
        return participant;
      }
      if (
        (participant.name === recent.name && participant.color === recent.color) ||
        Date.now() - recent.receivedAt > 1500
      ) {
        recentProfiles.delete(participant.clientId);
        return participant;
      }
      return {
        ...participant,
        name: recent.name,
        color: recent.color,
      };
    };
    const joinedAt = Date.now();
    localJoinedAtRef.current = joinedAt;
    lastPresenceTrackAtRef.current = 0;
    const initialSnapshot = latestRef.current;

    const connection = transport.connect({
      roomCode: targetRoomCode,
      localParticipant: {
        clientId: localClientId,
        rolePreference,
        joinedAt,
        name: initialSnapshot.state.player1.name,
        color: initialSnapshot.state.player1.color,
        ...(rolePreference === 'host'
          ? { startingMark: initialSnapshot.state.online.startingMark }
          : {}),
      },
      handlers: {
        onSubscribed: () => {
          if (disposed) return;
          dispatch({
            type: 'ONLINE_SUBSCRIBED',
            rolePreference,
          });
          if (rolePreference === 'guest' && !guestAdmitted) {
            clearGuestVerifyTimer();
            guestVerifyTimer = window.setTimeout(() => {
              guestVerifyTimer = null;
              if (disposed || guestAdmitted) return;
              reportConnectionError('timed_out');
            }, 5000);
          }
        },
        onPresenceSync: (participants) => {
          if (disposed) return;
          clearGuestVerifyTimer();

          if (rolePreference === 'guest') {
            const existingPeers = participants.filter((entry) => entry.clientId !== localClientId);
            const hasActiveHost = existingPeers.some((entry) => entry.rolePreference === 'host');

            if (!guestAdmitted) {
              if (existingPeers.length >= 2) {
                reportConnectionError('room_full');
                return;
              }

              if (!hasActiveHost) {
                reportConnectionError('room_not_found');
                return;
              }

              guestAdmitted = true;
              const alreadyTracked = participants.some((entry) => entry.clientId === localClientId);
              if (!alreadyTracked) {
                const latestPlayer = latestRef.current.state.player1;
                syncedProfileRef.current = {
                  connection,
                  name: latestPlayer.name,
                  color: latestPlayer.color,
                };
                lastPresenceTrackAtRef.current = Date.now();
                void connection.trackPresence({
                  clientId: localClientId,
                  rolePreference: 'guest',
                  joinedAt,
                  name: latestPlayer.name,
                  color: latestPlayer.color,
                });
                return;
              }
            } else if (!hasActiveHost) {
              const selfParticipant =
                participants.find((entry) => entry.clientId === localClientId) ?? null;
              prevOpponentIdRef.current = null;
              dispatch({
                type: 'ONLINE_PRESENCE_UPDATED',
                host: null,
                guest: selfParticipant,
                localSeat: 'player2',
              });
              if (hostReconnectTimer === null) {
                hostReconnectTimer = window.setTimeout(() => {
                  hostReconnectTimer = null;
                  if (disposed) return;
                  reportConnectionError('disconnected');
                }, ONLINE_HOST_RECONNECT_GRACE_MS);
              }
              return;
            } else {
              clearHostReconnectTimer();
            }
          }

          const assignment = resolveSeatAssignments(participants, localClientId);
          if (assignment.isRoomFull) {
            reportConnectionError('room_full');
            return;
          }

          dispatch({
            type: 'ONLINE_PRESENCE_UPDATED',
            host: applyRecentProfile(assignment.host),
            guest: applyRecentProfile(assignment.guest),
            localSeat: assignment.localSeat,
          });

          const opponentId =
            assignment.localSeat === 'player1'
              ? (assignment.guest?.clientId ?? null)
              : (assignment.host?.clientId ?? null);

          if (opponentId !== null && opponentId !== prevOpponentIdRef.current) {
            const snapshot = latestRef.current;
            void connection.sendProfileUpdate({
              clientId: localClientId,
              name: snapshot.state.player1.name,
              color: snapshot.state.player1.color,
            });
            if (assignment.localSeat === 'player1') {
              void connection.sendSnapshot({
                clientId: localClientId,
                roundSeq: snapshot.state.online.roundSeq,
                startingMark: snapshot.state.online.startingMark,
                board: snapshot.state.board,
                moveLog: snapshot.state.moveLog,
              });
            } else if (assignment.localSeat === 'player2') {
              void connection.sendSnapshotRequest({ clientId: localClientId });
            }
          }
          prevOpponentIdRef.current = opponentId;
        },
        onMove: (move) => {
          if (disposed || move.clientId === localClientId) {
            return;
          }
          const snapshot = latestRef.current;
          const seat = snapshot.state.online.localSeat;
          if (seat === 'player1' && move.mark !== 'O') {
            return;
          }
          if (seat === 'player2' && move.mark !== 'X') {
            return;
          }

          if (snapshot.state.soundEnabled && canApplyOnlineMove(snapshot.state, move)) {
            const nextBoard = [...snapshot.state.board];
            nextBoard[move.cellIndex] = move.mark;
            const nextEval = evaluateBoard(nextBoard);
            if (nextEval.status === 'won') playGameEffectSound('win');
            else if (nextEval.status === 'draw') playGameEffectSound('draw');
            else playGameEffectSound(getMoveSoundEvent(move.mark));
          }

          dispatch({
            type: 'APPLY_ONLINE_MOVE',
            move,
            defaults: snapshot.resolvedDefaults,
          });
        },
        onNewRound: (message) => {
          if (disposed || message.clientId === localClientId) {
            return;
          }
          const hostId = latestRef.current.state.online.hostParticipant?.clientId;
          setHighlightedCellIndex(null);
          dispatch({
            type: 'SYNC_ONLINE_NEW_ROUND',
            nextRoundSeq: message.nextRoundSeq,
            startingMark: message.startingMark,
            fromHost: hostId !== undefined && hostId === message.clientId,
          });
        },
        onProfileUpdate: (profile) => {
          if (disposed || profile.clientId === localClientId) {
            return;
          }
          recentProfiles.set(profile.clientId, {
            name: profile.name,
            color: profile.color,
            receivedAt: Date.now(),
          });
          dispatch({ type: 'ONLINE_OPPONENT_PROFILE', profile });
        },
        onSnapshot: (snapshot) => {
          if (disposed || snapshot.clientId === localClientId) {
            return;
          }
          dispatch({ type: 'ONLINE_SYNC_SNAPSHOT', snapshot, joinNonce });
        },
        onSnapshotRequest: (request) => {
          if (disposed || request.clientId === localClientId) {
            return;
          }
          const snapshot = latestRef.current;
          if (snapshot.state.online.localSeat !== 'player1') {
            return;
          }
          void connection.sendProfileUpdate({
            clientId: localClientId,
            name: snapshot.state.player1.name,
            color: snapshot.state.player1.color,
          });
          void connection.sendSnapshot({
            clientId: localClientId,
            roundSeq: snapshot.state.online.roundSeq,
            startingMark: snapshot.state.online.startingMark,
            board: snapshot.state.board,
            moveLog: snapshot.state.moveLog,
          });
        },
        onError: (errorCode) => {
          reportConnectionError(errorCode);
        },
      },
    });

    connectionRef.current = connection;
    syncedProfileRef.current = {
      connection,
      name: initialSnapshot.state.player1.name,
      color: initialSnapshot.state.player1.color,
    };

    return () => {
      disposed = true;
      clearGuestVerifyTimer();
      clearHostReconnectTimer();
      prevOpponentIdRef.current = null;
      if (presenceTrackTimerRef.current !== null) {
        window.clearTimeout(presenceTrackTimerRef.current);
        presenceTrackTimerRef.current = null;
      }
      if (connectionRef.current === connection) {
        connectionRef.current = null;
        localJoinedAtRef.current = null;
        lastPresenceTrackAtRef.current = 0;
      }
      if (syncedProfileRef.current?.connection === connection) {
        syncedProfileRef.current = null;
      }
      void connection.disconnect();
    };
  }, [
    shouldConnectRoom,
    state.online.roomCode,
    state.online.rolePreference,
    joinNonce,
    transport,
    localClientId,
  ]);

  // Sync local profile edits to active Supabase room without triggering presence loops.
  useEffect(() => {
    const connection = connectionRef.current;
    if (
      state.mode !== 'online' ||
      !connection ||
      (state.online.status !== 'waiting' && state.online.status !== 'connected')
    ) {
      return;
    }

    const lastSynced = syncedProfileRef.current;
    if (
      lastSynced &&
      lastSynced.connection === connection &&
      lastSynced.name === state.player1.name &&
      lastSynced.color === state.player1.color
    ) {
      return;
    }

    syncedProfileRef.current = {
      connection,
      name: state.player1.name,
      color: state.player1.color,
    };

    void connection.sendProfileUpdate({
      clientId: localClientId,
      name: state.player1.name,
      color: state.player1.color,
    });

    const joinedAt = localJoinedAtRef.current ?? Date.now();
    localJoinedAtRef.current = joinedAt;
    const presencePayload: OnlineParticipant = {
      clientId: localClientId,
      rolePreference: state.online.rolePreference,
      joinedAt,
      name: state.player1.name,
      color: state.player1.color,
      ...(state.online.rolePreference === 'host'
        ? { startingMark: latestRef.current.state.online.startingMark }
        : {}),
    };

    if (presenceTrackTimerRef.current !== null) {
      window.clearTimeout(presenceTrackTimerRef.current);
      presenceTrackTimerRef.current = null;
    }

    const elapsed = Date.now() - lastPresenceTrackAtRef.current;
    if (elapsed >= 500) {
      lastPresenceTrackAtRef.current = Date.now();
      void connection.trackPresence(presencePayload);
      return;
    }

    const expectedRolePreference = state.online.rolePreference;
    presenceTrackTimerRef.current = window.setTimeout(() => {
      presenceTrackTimerRef.current = null;
      if (connectionRef.current !== connection) {
        return;
      }
      const latestPlayer = latestRef.current.state.player1;
      lastPresenceTrackAtRef.current = Date.now();
      void connection.trackPresence({
        clientId: localClientId,
        rolePreference: expectedRolePreference,
        joinedAt,
        name: latestPlayer.name,
        color: latestPlayer.color,
        ...(expectedRolePreference === 'host'
          ? { startingMark: latestRef.current.state.online.startingMark }
          : {}),
      });
    }, 500 - elapsed);
  }, [
    state.mode,
    state.player1.name,
    state.player1.color,
    state.online.status,
    state.online.rolePreference,
    localClientId,
  ]);

  const selectTile = useCallback(
    (index: number) => {
      if (isBotTurn || evaluation.status !== 'playing' || state.board[index] !== null) {
        return;
      }

      if (state.mode === 'online') {
        if (isOnlineBoardLocked) {
          return;
        }
        const actor = currentTurn === 'X' ? activePlayers.player1 : activePlayers.player2;
        const move: OnlineMoveMessage = {
          clientId: localClientId,
          roundSeq: state.online.roundSeq,
          moveNumber: state.moveLog.length + 1,
          cellIndex: index,
          mark: currentTurn,
          playerName: actor.name,
          playerColor: actor.color,
          playedAt: new Date().toISOString(),
          matchId: createMatchId(state.moveNonce + 1),
        };

        if (state.soundEnabled) {
          const nextBoard = [...state.board];
          nextBoard[index] = currentTurn;
          const nextEval = evaluateBoard(nextBoard);
          if (nextEval.status === 'won') playGameEffectSound('win');
          else if (nextEval.status === 'draw') playGameEffectSound('draw');
          else playGameEffectSound(getMoveSoundEvent(currentTurn));
        }

        dispatch({
          type: 'APPLY_ONLINE_MOVE',
          move,
          defaults: resolvedDefaults,
        });
        void connectionRef.current?.sendMove(move);
        return;
      }

      if (state.soundEnabled) {
        const nextBoard = [...state.board];
        nextBoard[index] = currentTurn;
        const nextEval = evaluateBoard(nextBoard);
        if (nextEval.status === 'won') playGameEffectSound('win');
        else if (nextEval.status === 'draw') playGameEffectSound('draw');
        else playGameEffectSound(getMoveSoundEvent(currentTurn));
      }

      dispatch({
        type: 'APPLY_MOVE',
        index,
        defaults: resolvedDefaults,
        playedAt: new Date().toISOString(),
        matchId: createMatchId(state.moveNonce + 1),
      });
    },
    [
      isBotTurn,
      evaluation.status,
      state.board,
      state.mode,
      isOnlineBoardLocked,
      currentTurn,
      activePlayers,
      localClientId,
      state.online.roundSeq,
      state.moveLog.length,
      state.moveNonce,
      state.soundEnabled,
      resolvedDefaults,
    ],
  );

  // Schedule the local AI bot's response in single-player mode.
  useEffect(() => {
    if (!isBotTurn) {
      return;
    }

    const timerId = window.setTimeout(() => {
      const current = latestRef.current;
      if (
        current.state.mode !== 'single' ||
        evaluateBoard(current.state.board).status !== 'playing' ||
        getTurnMark(current.state.moveLog.length) !== 'O'
      ) {
        return;
      }

      const moveIndex = chooseBotMove(current.state.board, 'O', current.state.difficulty);
      if (moveIndex === null) {
        return;
      }

      if (current.state.soundEnabled) {
        const nextBoard = [...current.state.board];
        nextBoard[moveIndex] = 'O';
        const nextEval = evaluateBoard(nextBoard);
        if (nextEval.status === 'won') playGameEffectSound('win');
        else if (nextEval.status === 'draw') playGameEffectSound('draw');
        else playGameEffectSound(getMoveSoundEvent('O'));
      }

      dispatch({
        type: 'APPLY_MOVE',
        index: moveIndex,
        defaults: current.resolvedDefaults,
        playedAt: new Date().toISOString(),
        matchId: createMatchId(current.state.moveNonce + 1),
      });
    }, BOT_MOVE_DELAY_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [isBotTurn, state.board, state.difficulty, state.moveNonce]);

  const setMode = useCallback(
    (mode: GameMode) => {
      setHighlightedCellIndex(null);
      if (mode === 'single') {
        clearOnlineRoomSession(localClientId);
        if (state.online.roomCode !== null || state.online.invitedRoomCode !== null) {
          onRoomCodeChange?.(null);
        }
      }
      dispatch({ type: 'SET_MODE', mode });
    },
    [localClientId, state.online.roomCode, state.online.invitedRoomCode, onRoomCodeChange],
  );

  const setDifficulty = useCallback((difficulty: BotDifficulty) => {
    setHighlightedCellIndex(null);
    dispatch({ type: 'SET_DIFFICULTY', difficulty });
  }, []);

  const setPlayerName = useCallback((role: PlayerRole, name: string) => {
    dispatch({ type: 'SET_PLAYER_NAME', role, name });
  }, []);

  const setPlayerColor = useCallback((role: PlayerRole, color: string) => {
    dispatch({ type: 'SET_PLAYER_COLOR', role, color });
  }, []);

  const toggleSound = useCallback(() => {
    dispatch({ type: 'TOGGLE_SOUND' });
  }, []);

  const undoMove = useCallback(() => {
    setHighlightedCellIndex(null);
    dispatch({ type: 'UNDO_MOVE' });
  }, []);

  const rewindToMove = useCallback((moveNumber: number) => {
    setHighlightedCellIndex(null);
    dispatch({ type: 'REWIND_TO_MOVE', moveNumber });
  }, []);

  const startNewRound = useCallback(() => {
    setHighlightedCellIndex(null);
    if (state.mode === 'online') {
      if (!opponentPresent) {
        return;
      }
      const nextRoundSeq = state.online.roundSeq + 1;
      const startingMark = pickRandomStartingMark();
      dispatch({ type: 'START_ONLINE_NEW_ROUND', nextRoundSeq, startingMark });
      void connectionRef.current?.sendNewRound({
        clientId: localClientId,
        nextRoundSeq,
        startingMark,
      });
      return;
    }
    dispatch({ type: 'NEW_ROUND' });
  }, [state.mode, opponentPresent, state.online.roundSeq, localClientId]);

  const clearMatchHistory = useCallback(() => {
    dispatch({ type: 'CLEAR_HISTORY' });
  }, []);

  const createOnlineRoom = useCallback(
    (visibility?: OnlineRoomVisibility): string | null => {
      setHighlightedCellIndex(null);
      if (!isOnlineConfigured) {
        dispatch({ type: 'ONLINE_ERROR', errorCode: 'missing_config' });
        return null;
      }

      const roomCode = generateRoomCode();
      const startingMark = pickRandomStartingMark();
      dispatch({
        type: 'ONLINE_CONNECTING',
        roomCode,
        rolePreference: 'host',
        startingMark,
        visibility,
      });
      onRoomCodeChange?.(roomCode);
      return roomCode;
    },
    [isOnlineConfigured, onRoomCodeChange],
  );

  const setOnlineRoomVisibility = useCallback((visibility: OnlineRoomVisibility) => {
    dispatch({ type: 'ONLINE_SET_VISIBILITY', visibility });
  }, []);

  const joinOnlineRoom = useCallback(
    (rawCode: string): boolean => {
      setHighlightedCellIndex(null);
      if (!isOnlineConfigured) {
        dispatch({ type: 'ONLINE_ERROR', errorCode: 'missing_config' });
        return false;
      }

      const normalized = extractRoomCode(rawCode);
      if (!normalized) {
        dispatch({ type: 'ONLINE_ERROR', errorCode: 'invalid_room_code' });
        return false;
      }

      dispatch({
        type: 'ONLINE_CONNECTING',
        roomCode: normalized,
        rolePreference: 'guest',
      });
      onRoomCodeChange?.(normalized);
      return true;
    },
    [isOnlineConfigured, onRoomCodeChange],
  );

  const reconnectOnlineRoom = useCallback((): boolean => {
    setHighlightedCellIndex(null);
    if (!isOnlineConfigured) {
      dispatch({ type: 'ONLINE_ERROR', errorCode: 'missing_config' });
      return false;
    }
    if (state.online.roomCode === null) {
      return false;
    }
    dispatch({ type: 'ONLINE_RECONNECT' });
    return true;
  }, [isOnlineConfigured, state.online.roomCode]);

  const leaveOnlineRoom = useCallback(() => {
    setHighlightedCellIndex(null);
    clearOnlineRoomSession(localClientId);
    dispatch({ type: 'ONLINE_LEAVE' });
    onRoomCodeChange?.(null);
  }, [localClientId, onRoomCodeChange]);

  const clearOnlineError = useCallback(() => {
    clearOnlineRoomSession(localClientId);
    if (state.online.roomCode !== null) {
      onRoomCodeChange?.(null);
    }
    dispatch({ type: 'ONLINE_CLEAR_ERROR' });
  }, [localClientId, state.online.roomCode, onRoomCodeChange]);

  const canUndo =
    state.mode !== 'online' && evaluation.status === 'playing' && state.moveLog.length > 0;
  const canStartNewRound = state.mode !== 'online' || opponentPresent;

  const onlineState: OnlineRoomState = {
    isConfigured: isOnlineConfigured,
    roomCode: state.online.roomCode,
    invitedRoomCode: state.online.invitedRoomCode,
    visibility: state.online.visibility,
    status: state.online.status,
    errorCode: state.online.errorCode,
    localSeat: state.online.localSeat,
    localClientId,
    hostParticipant: state.online.hostParticipant,
    guestParticipant: state.online.guestParticipant,
    roundSeq: state.online.roundSeq,
    startingMark: state.online.startingMark,
  };

  const availableRooms = useMemo(
    () =>
      shouldBrowseLobby
        ? rawAvailableRooms.filter((room) => room.hostClientId !== localClientId)
        : [],
    [shouldBrowseLobby, rawAvailableRooms, localClientId],
  );
  const lobbyStatus: OnlineLobbyStatus = shouldBrowseLobby ? rawLobbyStatus : 'idle';

  return {
    mode: state.mode,
    difficulty: state.difficulty,
    soundEnabled: state.soundEnabled,
    player1Config,
    player2Config,
    player1DisplayName: activePlayers.player1.name,
    player2DisplayName: activePlayers.player2.name,
    board: state.board,
    moveLog: state.moveLog,
    lastMove: state.lastMove,
    roundResetNonce: state.roundResetNonce,
    status: evaluation.status,
    winResult: evaluation.winResult,
    currentTurn,
    isBotTurn,
    canUndo,
    matchHistory: state.matchHistory,
    scoreboard,
    highlightedCellIndex,
    online: onlineState,
    availableRooms,
    lobbyStatus,
    isOnlineConfigured,
    isOnlineWaitingForTurn,
    canStartNewRound,
    setHighlightedCellIndex,
    selectTile,
    setMode,
    setDifficulty,
    setPlayerName,
    setPlayerColor,
    toggleSound,
    undoMove,
    rewindToMove,
    startNewRound,
    clearMatchHistory,
    createOnlineRoom,
    joinOnlineRoom,
    setOnlineRoomVisibility,
    reconnectOnlineRoom,
    leaveOnlineRoom,
    clearOnlineError,
  };
}
