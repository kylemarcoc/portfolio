import { useEffect, useState } from 'react';
import type { PersistedOnlineRoomSession } from '../types/tic-tac-toe.types';
import { generateOpaqueClientId } from '../utils/online-protocol';
import {
  clearOnlineRoomSession,
  loadOnlineRoomSession,
  saveOnlineRoomSession,
  saveTicTacToeState,
} from '../utils/storage';
import type { InternalGameState } from './gameReducer';

const activeClientIds = new Set<string>();

/** Restores or creates a tab-unique client identity and registers it while mounted. */
export function useSessionBootstrap(initialNormalizedRoom: string | null): {
  clientId: string;
  resumedSession: PersistedOnlineRoomSession | null;
} {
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

  useEffect(() => {
    activeClientIds.add(sessionBootstrap.clientId);
    return () => {
      activeClientIds.delete(sessionBootstrap.clientId);
    };
  }, [sessionBootstrap.clientId]);

  return sessionBootstrap;
}

/** Persists local preferences in localStorage and the active room session in sessionStorage. */
export function useGamePersistence(state: InternalGameState, localClientId: string): void {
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
}
