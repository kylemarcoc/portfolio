import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { defaultSupabaseRoomTransport, type OnlineRoomTransport } from '../api/supabase-realtime';
import { DEFAULT_PLAYER1_COLOR, DEFAULT_PLAYER2_COLOR } from '../constants/game-config';
import type {
  BoardState,
  BotDifficulty,
  GameMode,
  GameStatus,
  MatchRecord,
  MoveRecord,
  OnlineLobbyRoom,
  OnlineLobbyStatus,
  OnlineRoomState,
  OnlineRoomVisibility,
  PlayerConfig,
  PlayerMark,
  PlayerRole,
  WinResult,
} from '../types/tic-tac-toe.types';
import { evaluateBoard, getTurnMark } from '../utils/game-engine';
import {
  extractRoomCode,
  generateRoomCode,
  normalizeRoomCode,
  type OnlineMoveMessage,
  pickRandomStartingMark,
} from '../utils/online-protocol';
import { playBoardMoveSound } from '../utils/sound-effects';
import { clearOnlineRoomSession } from '../utils/storage';
import {
  createInitialState,
  createMatchId,
  gameReducer,
  getActivePlayers,
  type PlayerDisplayDefaults,
} from './gameReducer';
import { useBotMoveEffect } from './useBotMoveEffect';
import { useGamePersistence, useSessionBootstrap } from './useGamePersistence';
import { useOnlineLobby } from './useOnlineLobby';
import { useOnlineRoom } from './useOnlineRoom';

export type { PlayerDisplayDefaults };

export interface UseTicTacToeOptions {
  initialRoomCode?: string | null;
  onRoomCodeChange?: (roomCode: string | null) => void;
  transport?: OnlineRoomTransport;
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

  const sessionBootstrap = useSessionBootstrap(initialNormalizedRoom);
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

  useGamePersistence(state, localClientId);

  const { availableRooms, lobbyStatus, disconnectLobbyForPageHide, triggerLobbyReconnect } =
    useOnlineLobby({
      isOnlineConfigured,
      mode: state.mode,
      roomCode: state.online.roomCode,
      invitedRoomCode: state.online.invitedRoomCode,
      rolePreference: state.online.rolePreference,
      visibility: state.online.visibility,
      status: state.online.status,
      guestParticipant: state.online.guestParticipant,
      hostName: activePlayers.player1.name,
      hostColor: activePlayers.player1.color,
      transport,
      localClientId,
    });

  const { connectionRef, disconnectRoomForPageHide } = useOnlineRoom({
    state,
    initialNormalizedRoom,
    localClientId,
    transport,
    latestRef,
    dispatch,
    setHighlightedCellIndex,
  });

  // Remove active Realtime channels on pagehide (tab close/reload) and reconnect on bfcache restore.
  useEffect(() => {
    const handlePageHide = () => {
      disconnectRoomForPageHide();
      disconnectLobbyForPageHide();
    };
    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) {
        return;
      }
      if (latestRef.current.state.online.roomCode !== null) {
        dispatch({ type: 'ONLINE_RECONNECT' });
      }
      triggerLobbyReconnect();
    };

    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [disconnectRoomForPageHide, disconnectLobbyForPageHide, triggerLobbyReconnect]);

  useBotMoveEffect({
    isBotTurn,
    board: state.board,
    difficulty: state.difficulty,
    moveNonce: state.moveNonce,
    latestRef,
    dispatch,
  });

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
          playBoardMoveSound(state.board, index, currentTurn);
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
        playBoardMoveSound(state.board, index, currentTurn);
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
      connectionRef,
    ],
  );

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
  }, [state.mode, opponentPresent, state.online.roundSeq, localClientId, connectionRef]);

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
