import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { OnlineLobbyConnection, OnlineRoomTransport } from '../api/supabase-realtime';
import type {
  GameMode,
  OnlineConnectionStatus,
  OnlineLobbyRoom,
  OnlineLobbyStatus,
  OnlineParticipant,
  OnlineRolePreference,
  OnlineRoomVisibility,
} from '../types/tic-tac-toe.types';

interface UseOnlineLobbyParams {
  isOnlineConfigured: boolean;
  mode: GameMode;
  roomCode: string | null;
  invitedRoomCode: string | null;
  rolePreference: OnlineRolePreference;
  visibility: OnlineRoomVisibility;
  status: OnlineConnectionStatus;
  guestParticipant: OnlineParticipant | null;
  hostName: string;
  hostColor: string;
  transport: OnlineRoomTransport;
  localClientId: string;
}

/** Manages the shared Supabase Realtime public room lobby Presence channel. */
export function useOnlineLobby({
  isOnlineConfigured,
  mode,
  roomCode,
  invitedRoomCode,
  rolePreference,
  visibility,
  status,
  guestParticipant,
  hostName,
  hostColor,
  transport,
  localClientId,
}: UseOnlineLobbyParams) {
  const [rawAvailableRooms, setRawAvailableRooms] = useState<readonly OnlineLobbyRoom[]>([]);
  const [rawLobbyStatus, setRawLobbyStatus] = useState<OnlineLobbyStatus>('idle');
  const [lobbyReconnectNonce, setLobbyReconnectNonce] = useState(0);
  const lobbyConnectionRef = useRef<OnlineLobbyConnection | null>(null);
  const roomCreatedAtRef = useRef<{ roomCode: string | null; timestamp: number }>({
    roomCode: null,
    timestamp: 0,
  });

  const shouldBrowseLobby =
    isOnlineConfigured &&
    mode === 'online' &&
    roomCode === null &&
    invitedRoomCode === null &&
    typeof transport.connectLobby === 'function';

  const shouldAdvertisePublicRoom =
    isOnlineConfigured &&
    mode === 'online' &&
    roomCode !== null &&
    rolePreference === 'host' &&
    visibility === 'public' &&
    status === 'waiting' &&
    guestParticipant === null &&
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
        onStatusChange: (nextStatus) => {
          if (disposed) return;
          setRawLobbyStatus(nextStatus);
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
    if (!shouldAdvertisePublicRoom || roomCode === null) {
      void lobbyConnection.unadvertiseRoom();
      return;
    }

    if (roomCreatedAtRef.current.roomCode !== roomCode) {
      roomCreatedAtRef.current = {
        roomCode,
        timestamp: Date.now(),
      };
    }

    void lobbyConnection.advertiseRoom({
      roomCode,
      hostClientId: localClientId,
      hostName,
      hostColor,
      createdAt: roomCreatedAtRef.current.timestamp,
    });
  }, [
    shouldAdvertisePublicRoom,
    needsLobbyConnection,
    lobbyReconnectNonce,
    roomCode,
    hostName,
    hostColor,
    localClientId,
  ]);

  const availableRooms = useMemo(
    () =>
      shouldBrowseLobby
        ? rawAvailableRooms.filter((room) => room.hostClientId !== localClientId)
        : [],
    [shouldBrowseLobby, rawAvailableRooms, localClientId],
  );
  const lobbyStatus: OnlineLobbyStatus = shouldBrowseLobby ? rawLobbyStatus : 'idle';

  const disconnectLobbyForPageHide = useCallback(() => {
    void lobbyConnectionRef.current?.disconnect({ skipUntrack: true });
  }, []);

  const triggerLobbyReconnect = useCallback(() => {
    setLobbyReconnectNonce((nonce) => nonce + 1);
  }, []);

  return {
    availableRooms,
    lobbyStatus,
    disconnectLobbyForPageHide,
    triggerLobbyReconnect,
  };
}
