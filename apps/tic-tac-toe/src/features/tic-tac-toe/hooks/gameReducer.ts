import {
  DEFAULT_BOT_COLOR,
  DEFAULT_PLAYER1_COLOR,
  DEFAULT_PLAYER2_COLOR,
  MAX_MATCH_HISTORY_ITEMS,
  PLAYER_NAME_MAX_LENGTH,
} from '../constants/game-config';
import type {
  BoardState,
  BotDifficulty,
  GameMode,
  MatchRecord,
  MoveRecord,
  OnlineConnectionErrorCode,
  OnlineConnectionStatus,
  OnlineParticipant,
  OnlineRolePreference,
  OnlineRoomVisibility,
  PendingGuestResult,
  PersistedOnlineRoomSession,
  PersistedTicTacToeState,
  PlayerMark,
  PlayerRole,
} from '../types/tic-tac-toe.types';
import {
  createEmptyBoard,
  evaluateBoard,
  getCellPosition,
  getTurnMark,
  normalizeHexColor,
} from '../utils/game-engine';
import type {
  OnlineMoveMessage,
  OnlineProfileMessage,
  OnlineSnapshotMessage,
} from '../utils/online-protocol';
import { loadTicTacToeState } from '../utils/storage';

export interface PlayerDisplayDefaults {
  player1Name: string;
  player2Name: string;
  botName: string;
}

export interface InternalOnlineState {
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

export interface InternalGameState extends PersistedTicTacToeState {
  board: BoardState;
  moveLog: readonly MoveRecord[];
  lastMove: { index: number; nonce: number } | null;
  moveNonce: number;
  roundResetNonce: number;
  pendingGuestResult: PendingGuestResult | null;
  online: InternalOnlineState;
}

export type GameAction =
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

export interface InitialStateSeed {
  initialRoomCode: string | null;
  resumedSession: PersistedOnlineRoomSession | null;
}

export function createMatchId(nonce: number): string {
  return `match-${Date.now()}-${nonce}`;
}

export function resolvePlayerName(rawName: string, fallback: string): string {
  const trimmed = rawName.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

export function getActivePlayers(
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

export function createInitialOnlineState(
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

export function createInitialState({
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

export function canApplyOnlineMove(state: InternalGameState, move: OnlineMoveMessage): boolean {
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

/** Pure state reducer for local, AI, and Supabase Realtime Tic Tac Toe games. */
export function gameReducer(state: InternalGameState, action: GameAction): InternalGameState {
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
