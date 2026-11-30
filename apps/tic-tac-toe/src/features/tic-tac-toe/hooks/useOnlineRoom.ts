import { useCallback, useEffect, useRef, type Dispatch, type RefObject } from 'react';
import type { OnlineRoomConnection, OnlineRoomTransport } from '../api/supabase-realtime';
import {
  ONLINE_HOST_RECONNECT_GRACE_MS,
  ONLINE_HOST_SNAPSHOT_TIMEOUT_MS,
} from '../constants/game-config';
import type { OnlineConnectionErrorCode, OnlineParticipant } from '../types/tic-tac-toe.types';
import { resolveSeatAssignments } from '../utils/online-protocol';
import { playBoardMoveSound } from '../utils/sound-effects';
import {
  canApplyOnlineMove,
  type GameAction,
  type InternalGameState,
  type PlayerDisplayDefaults,
} from './gameReducer';

interface UseOnlineRoomParams {
  state: InternalGameState;
  initialNormalizedRoom: string | null;
  localClientId: string;
  transport: OnlineRoomTransport;
  latestRef: RefObject<{
    state: InternalGameState;
    resolvedDefaults: PlayerDisplayDefaults;
  }>;
  dispatch: Dispatch<GameAction>;
  setHighlightedCellIndex: (index: number | null) => void;
}

/** Manages the active Supabase Realtime room connection, snapshot recovery, and profile sync. */
export function useOnlineRoom({
  state,
  initialNormalizedRoom,
  localClientId,
  transport,
  latestRef,
  dispatch,
  setHighlightedCellIndex,
}: UseOnlineRoomParams) {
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
  }, [initialNormalizedRoom, latestRef, dispatch]);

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
  }, [joinNonce, snapshotHostId, dispatch]);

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
            playBoardMoveSound(snapshot.state.board, move.cellIndex, move.mark);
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
    latestRef,
    dispatch,
    setHighlightedCellIndex,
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
    latestRef,
  ]);

  const disconnectRoomForPageHide = useCallback(() => {
    void connectionRef.current?.disconnect({ skipUntrack: true });
  }, []);

  return {
    connectionRef,
    disconnectRoomForPageHide,
  };
}
