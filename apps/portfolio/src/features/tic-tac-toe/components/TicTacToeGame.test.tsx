import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createInstance } from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  OnlineLobbyHandlers,
  OnlineRoomHandlers,
  OnlineRoomTransport,
} from '../api/supabase-realtime';
import type { OnlineLobbyRoom, OnlineParticipant, PlayerMark } from '../types/tic-tac-toe.types';
import { TicTacToeGame } from './TicTacToeGame';

function stubStartingMarkSequence(marks: readonly PlayerMark[]) {
  let cursor = 0;
  const originalGetRandomValues = globalThis.crypto.getRandomValues.bind(globalThis.crypto);
  return vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation((array) => {
    if (array instanceof Uint8Array && array.length === 1) {
      const nextMark = marks[Math.min(cursor, marks.length - 1)] ?? 'X';
      cursor += 1;
      array[0] = nextMark === 'X' ? 0 : 1;
      return array;
    }
    return originalGetRandomValues(array);
  });
}

function createTestI18n() {
  const instance = createInstance();
  void instance.use(initReactI18next).init({
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
    resources: {
      en: {
        translation: {
          ticTacToe: {
            eyebrow: 'Realtime Demo',
            title: 'Tic Tac Toe',
            description: 'Challenge another player online via Supabase Realtime.',
            defaults: { player1: 'Player 1', player2: 'Player 2', bot: 'Bot' },
            modes: { single: 'Single player', multiplayer: 'Multiplayer', online: 'Online' },
            difficulty: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
            colors: {
              teal: 'Teal',
              cobalt: 'Cobalt',
              violet: 'Violet',
              rose: 'Rose',
              amber: 'Amber',
              cyan: 'Cyan',
              orange: 'Orange',
              emerald: 'Emerald',
            },
            setup: {
              modeGroupLabel: 'Game mode',
              difficultyLabel: 'AI difficulty',
              soundOn: 'Sound effects on',
              soundOff: 'Sound effects muted',
              player1Label: 'Player 1',
              player2Label: 'Player 2',
              botLabel: 'AI Opponent',
              youBadge: 'You',
              liveBadge: 'Online',
              yourProfileLabel: 'Your online profile',
              opponentSlotLabel: 'Online opponent',
              pendingMarkLabel: 'Seat assigned in room',
              waitingOpponentCardTitle: 'Waiting for opponent to join',
              waitingOpponentCardHint: 'Share invite link.',
              preJoinOpponentCardHint: 'Create or accept an invite.',
              markLabel: 'Mark: {{mark}}',
              colorLabel: 'Player color',
              customColor: 'Custom',
              customColorAria: 'Custom color for {{player}}',
              colorPresetsAria: 'Preset colors for {{player}}',
            },
            online: {
              panelTitle: 'Online room · Supabase Realtime',
              notConfiguredTitle: 'Supabase environment variables required for Online mode',
              notConfiguredDescription: 'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
              notConfiguredShort: 'Add Supabase public env vars to play online',
              createPrompt:
                'Customize your profile, then create a room or join with a code or link.',
              createRoom: 'Create online room',
              visibilityLabel: 'Room visibility',
              visibilityPublic: 'Public',
              visibilityPrivate: 'Private (invite-only)',
              visibilityPublicHint: 'Listed in Available rooms below so anyone can join.',
              visibilityPrivateHint:
                'Hidden from Available rooms — joinable only with the room code or invite link.',
              availableRoomsTitle: 'Available rooms',
              availableRoomsCount: '{{count}} open',
              availableRoomsLive: 'Live',
              availableRoomsLoading: 'Connecting…',
              availableRoomsLoadingDescription: 'Checking for open public rooms…',
              availableRoomsEmpty:
                'No public rooms open right now. Create a public room above or join a private room with a code or link.',
              availableRoomsError:
                'Unable to load available rooms right now. You can still join with a room code or invite link.',
              joinListedRoom: 'Join',
              joinListedRoomAria: 'Join {{player}} in room {{code}}',
              joinPrompt: 'Customize your profile, then join this room.',
              roomCodeLabel: 'Join with room code or invite link',
              roomCodePlaceholder: 'e.g. K7M9P2 or paste invite link',
              joinRoom: 'Join room',
              roomBadge: 'Room {{code}}',
              copyLink: 'Copy invite link',
              copiedLink: 'Invite link copied!',
              copyCode: 'Copy code',
              copiedCode: 'Code copied!',
              reconnect: 'Reconnect',
              leaveRoom: 'Leave room',
              statusIdle: 'Create an online room to start playing',
              statusConnecting: 'Connecting to room {{code}}…',
              statusWaitingOpponent: 'Waiting for opponent in room {{code}}…',
              statusConnected: 'Connected · 2 players in room',
              waitingRoomTitle: 'Waiting for your opponent to join',
              waitingRoomDescription:
                'Share the room code or invite link below. The game starts automatically as soon as your opponent joins.',
              waitingRoomReady: 'Ready',
              waitingRoomOpponentPending: 'Waiting to join…',
              waitingRoomErrorTitle: 'Unable to connect to room',
              opponentLabel: 'Opponent',
              yourTurn: 'Your turn · {{player}} ({{mark}})',
              opponentTurn: 'Waiting for opponent · {{player}} ({{mark}})…',
              errors: {
                missing_config: 'Supabase Realtime is not configured.',
                invalid_room_code:
                  'Enter a valid 4–12 character room code or paste a valid room invite link.',
                room_not_found:
                  'This room does not exist or has no active host. Ask a player to create a room and share the invite link.',
                room_full: 'This room already has two players connected.',
                channel_error: 'Unable to reach Supabase Realtime.',
                timed_out: 'Connection to the online room timed out.',
                disconnected: 'Disconnected from the online room.',
              },
            },
            status: {
              turn: "{{player}}'s turn ({{mark}})",
              botThinking: '{{player}} is thinking…',
              won: '{{player}} ({{mark}}) wins!',
              draw: "It's a draw!",
            },
            board: {
              gridLabel: 'Tic Tac Toe board',
              moveCount: '{{count}} / 9 moves',
              emptyCellAria: 'Row {{row}}, Column {{column}} ({{code}}), empty',
              occupiedCellAria: 'Row {{row}}, Column {{column}} ({{code}}), {{mark}} by {{player}}',
              undo: 'Undo move',
              editProfile: 'Edit profile',
              restartRound: 'Restart round',
              playAgain: 'Play again',
            },
            dialogs: {
              closeLabel: 'Close confirmation dialog',
              leaveRoom: {
                title: 'Leave this room?',
                activeDescription:
                  'Leaving disconnects you from the match. This room’s scoreboard and game history will be cleared and are not saved to a database.',
                waitingDescription:
                  'You will leave room {{code}} and return to setup. Any shared invite link will no longer connect to you.',
                confirm: 'Leave room',
                cancel: 'Stay in room',
              },
              restartRound: {
                title: 'Restart this round?',
                description:
                  'This clears the current board for both players and randomly chooses who moves first. Completed games on the scoreboard stay intact.',
                confirm: 'Restart round',
                cancel: 'Keep playing',
              },
              editProfile: {
                title: 'Edit your profile',
                description: 'Updates your name and mark color live for both players in this room.',
                soloDescription: 'Updates your name and mark color for solo matches.',
                nameLabel: 'Player name',
                closeLabel: 'Close profile editor',
                done: 'Done',
              },
              joinRoom: {
                title: 'Join a room',
                description: 'Enter a room code or paste an invite link to join your opponent.',
                closeLabel: 'Close join room dialog',
                cancel: 'Cancel',
              },
            },
            scoreboard: {
              title: 'Scoreboard',
              totalMatches: '{{count}} games',
              draws: 'Draws',
            },
            history: {
              panelAria: 'Game scoreboard and history',
              roomOnlyBadge: 'This room only',
              roomOnlyTitle: 'This room only — not saved to a database.',
              roomOnlyDescription:
                'The scoreboard and game history stay in this room only and reset once you leave.',
              moveLogTitle: 'Current game moves',
              moveLogCaption: 'Move-by-move history of the active Tic Tac Toe round',
              moveLogEmpty: 'Select any tile on the board to record the first move.',
              matchHistoryTitle: 'Game history',
              matchHistoryCaption: 'Completed Tic Tac Toe games and winners',
              matchHistoryEmpty:
                'Finish a round to record its result for this room only (nothing is saved to a database).',
              matchHistoryEmptyLocal: 'Finish a round to record its result for this session.',
              clearHistory: 'Clear history',
              rewind: 'Rewind',
              latestMove: 'Latest',
              modeBot: 'Bot · {{difficulty}}',
              versus: 'vs',
              drawBadge: 'Draw',
              columns: {
                turn: '#',
                player: 'Player',
                tile: 'Tile',
                action: 'Action',
                game: '#',
                mode: 'Match',
                result: 'Winner',
                moves: 'Moves',
              },
            },
            techStack: {
              eyebrow: 'Tech Stack',
              title: 'Technologies powering this page',
              description:
                'Built with client-side browser APIs and ephemeral realtime messaging—no custom backend server or database required.',
              items: {
                reactTypescript: {
                  name: 'React 19 & TypeScript',
                  detail: 'Component architecture and typed protocol validation.',
                },
                supabaseRealtime: {
                  name: 'Supabase Realtime',
                  detail: 'Ephemeral Presence and Broadcast channels.',
                },
                tailwindUi: {
                  name: 'Tailwind CSS & @portfolio/ui',
                  detail: 'Responsive layout and shared UI components.',
                },
                webAudio: {
                  name: 'Web Audio API',
                  detail: 'Browser-synthesized sound effects.',
                },
                webCrypto: {
                  name: 'Web Crypto API',
                  detail: 'Cryptographically random room codes and turns.',
                },
                routerI18n: {
                  name: 'React Router & i18next',
                  detail: 'Shareable ?room= invite links and localization.',
                },
              },
            },
          },
        },
      },
    },
  });
  return instance;
}

function createMemoryOnlineTransport(): OnlineRoomTransport {
  interface PeerEntry {
    clientId: string;
    participant: OnlineParticipant;
    tracked: boolean;
    handlers: OnlineRoomHandlers;
  }

  interface LobbyEntry {
    clientId: string;
    handlers: OnlineLobbyHandlers;
    room: OnlineLobbyRoom | null;
  }

  const rooms = new Map<string, Map<string, PeerEntry>>();
  const lobbySubscribers = new Map<string, LobbyEntry>();
  const broadcastLobby = () => {
    const listedRooms: OnlineLobbyRoom[] = [...lobbySubscribers.values()]
      .filter((entry): entry is LobbyEntry & { room: OnlineLobbyRoom } => entry.room !== null)
      .map((entry) => entry.room)
      .sort((a, b) => b.createdAt - a.createdAt || a.roomCode.localeCompare(b.roomCode));
    for (const subscriber of lobbySubscribers.values()) {
      subscriber.handlers.onRoomsSync(listedRooms);
    }
  };
  const getTrackedParticipants = (roomCode: string): OnlineParticipant[] => {
    const room = rooms.get(roomCode);
    if (!room) return [];
    return [...room.values()].filter((entry) => entry.tracked).map((entry) => entry.participant);
  };
  const broadcastPresence = (roomCode: string) => {
    const room = rooms.get(roomCode);
    if (!room) return;
    const participants = getTrackedParticipants(roomCode);
    for (const entry of room.values()) {
      entry.handlers.onPresenceSync(participants);
    }
  };

  return {
    isConfigured: () => true,
    connect: ({ roomCode, localParticipant, handlers }) => {
      let room = rooms.get(roomCode);
      if (!room) {
        room = new Map();
        rooms.set(roomCode, room);
      }
      const entry: PeerEntry = {
        clientId: localParticipant.clientId,
        participant: localParticipant,
        tracked: localParticipant.rolePreference === 'host',
        handlers,
      };
      room.set(localParticipant.clientId, entry);
      queueMicrotask(() => {
        if (rooms.get(roomCode)?.has(localParticipant.clientId)) {
          handlers.onSubscribed();
          if (entry.tracked) {
            broadcastPresence(roomCode);
          } else {
            handlers.onPresenceSync(getTrackedParticipants(roomCode));
          }
        }
      });

      const forward = (cb: (target: PeerEntry) => void) => {
        const peers = rooms.get(roomCode);
        if (!peers) return;
        for (const target of peers.values()) {
          if (target.clientId !== localParticipant.clientId) cb(target);
        }
      };

      return {
        trackPresence: async (participant) => {
          entry.participant = participant;
          entry.tracked = true;
          broadcastPresence(roomCode);
        },
        sendMove: async (move) => forward((target) => target.handlers.onMove(move)),
        sendNewRound: async (msg) => forward((target) => target.handlers.onNewRound(msg)),
        sendProfileUpdate: async (profile) =>
          forward((target) => target.handlers.onProfileUpdate(profile)),
        sendSnapshot: async (snapshot) => forward((target) => target.handlers.onSnapshot(snapshot)),
        sendSnapshotRequest: async (request) =>
          forward((target) => target.handlers.onSnapshotRequest(request)),
        disconnect: async () => {
          const peers = rooms.get(roomCode);
          if (!peers) return;
          const wasTracked = entry.tracked;
          peers.delete(localParticipant.clientId);
          if (peers.size === 0) {
            rooms.delete(roomCode);
          } else if (wasTracked) {
            broadcastPresence(roomCode);
          }
        },
      };
    },
    connectLobby: ({ clientId, handlers }) => {
      const entry: LobbyEntry = { clientId, handlers, room: null };
      lobbySubscribers.set(clientId, entry);
      handlers.onStatusChange?.('connecting');
      queueMicrotask(() => {
        if (lobbySubscribers.get(clientId) === entry) {
          handlers.onStatusChange?.('connected');
          broadcastLobby();
        }
      });

      return {
        advertiseRoom: async (room) => {
          if (lobbySubscribers.get(clientId) !== entry) return;
          entry.room = room;
          broadcastLobby();
        },
        unadvertiseRoom: async () => {
          if (lobbySubscribers.get(clientId) !== entry) return;
          if (entry.room !== null) {
            entry.room = null;
            broadcastLobby();
          }
        },
        disconnect: async () => {
          if (lobbySubscribers.get(clientId) !== entry) return;
          const hadRoom = entry.room !== null;
          lobbySubscribers.delete(clientId);
          if (hadRoom) {
            broadcastLobby();
          }
        },
      };
    },
  };
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('TicTacToeGame', () => {
  it('shows setup initially and emphasizes waiting for opponent after creating a room without showing the game', async () => {
    const transport = createMemoryOnlineTransport();

    render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );

    expect(screen.getByRole('button', { name: 'Online' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: 'Single player' }).getAttribute('aria-pressed')).toBe(
      'false',
    );
    expect(screen.queryByRole('button', { name: 'Multiplayer' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'AI difficulty' })).toBeNull();
    expect(
      screen.queryByRole('textbox', { name: 'Join with room code or invite link' }),
    ).toBeNull();
    expect(screen.getByRole('button', { name: 'Join room' }).getAttribute('aria-haspopup')).toBe(
      'dialog',
    );
    expect(screen.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();
    expect(screen.queryByRole('complementary', { name: 'Game scoreboard and history' })).toBeNull();

    const createRoomButton = screen.getByRole('button', { name: 'Create online room' });
    const profileInput = screen.getByRole('textbox', { name: /Your online profile/ });
    expect(createRoomButton).toBeTruthy();
    expect(profileInput).toBeTruthy();
    expect(profileInput.compareDocumentPosition(createRoomButton)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );

    const soundButton = screen.getByRole('button', { name: 'Sound effects on' });
    expect(soundButton.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(soundButton);
    const mutedButton = screen.getByRole('button', { name: 'Sound effects muted' });
    expect(mutedButton.getAttribute('aria-pressed')).toBe('false');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Create online room' }));
      await Promise.resolve();
    });

    expect(screen.queryByRole('button', { name: 'Create online room' })).toBeNull();
    expect(screen.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();
    expect(screen.queryByRole('complementary', { name: 'Game scoreboard and history' })).toBeNull();
    expect(screen.queryByRole('textbox', { name: /Your online profile/ })).toBeNull();
    const waitingHeading = screen.getByRole('heading', {
      level: 2,
      name: 'Waiting for your opponent to join',
    });
    expect(waitingHeading).toBeTruthy();
    expect(screen.getByText(/^Room [A-Z0-9]{6}$/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy invite link' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeTruthy();
    const leaveRoomButton = screen.getByRole('button', { name: 'Leave room' });
    expect(leaveRoomButton).toBeTruthy();
    expect(leaveRoomButton.compareDocumentPosition(waitingHeading)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('shows setup notice in Online mode without revealing the game when Supabase env vars are unconfigured', () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY', '');

    render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame />
      </I18nextProvider>,
    );

    expect(
      screen.getByText('Supabase environment variables required for Online mode'),
    ).toBeTruthy();
    expect(screen.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();
  });

  it('supports solo play against the local AI with difficulty controls, undo, and profile editing', () => {
    vi.useFakeTimers();
    const transport = createMemoryOnlineTransport();

    render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Single player' }));

    expect(screen.getByRole('button', { name: 'Single player' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('group', { name: 'AI difficulty' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Medium' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('grid', { name: 'Tic Tac Toe board' })).toBeTruthy();
    expect(screen.getByText('Finish a round to record its result for this session.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Hard' }));
    expect(screen.getByRole('button', { name: 'Hard' }).getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: /Row 1, Column 1 \(A1\), empty/ }));
    expect(screen.getByText('Bot is thinking…')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(screen.getByText('2 / 9 moves')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Undo move' }));
    expect(screen.getByText('0 / 9 moves')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }));
    expect(screen.getByText('Updates your name and mark color for solo matches.')).toBeTruthy();
    const nameInput = screen.getByRole('textbox', { name: 'Player name' });
    fireEvent.change(nameInput, { target: { value: 'Kyle' } });
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByText("Kyle's turn (X)")).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Online' }));
    expect(screen.getByRole('button', { name: 'Create online room' })).toBeTruthy();
    expect(screen.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();
  });

  it('waits for opponent after creating a room, reveals only the game once joined, and plays a synced match', async () => {
    stubStartingMarkSequence(['X', 'O']);
    const transport = createMemoryOnlineTransport();

    const hostRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );
    const host = within(hostRender.container);

    fireEvent.change(host.getByRole('textbox', { name: /Your online profile/ }), {
      target: { value: 'Kyle' },
    });
    fireEvent.click(
      within(host.getByRole('group', { name: 'Preset colors for Your online profile' })).getByRole(
        'button',
        { name: 'Violet' },
      ),
    );

    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Create online room' }));
      await Promise.resolve();
    });

    const roomBadge = host.getByText(/^Room [A-Z0-9]{6}$/);
    const createdCode = roomBadge.textContent?.replace('Room ', '') ?? '';
    expect(createdCode).toMatch(/^[A-Z0-9]{6}$/);
    expect(host.queryByRole('button', { name: 'Create online room' })).toBeNull();
    expect(host.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();
    expect(host.queryByRole('complementary', { name: 'Game scoreboard and history' })).toBeNull();
    expect(
      host.getByRole('heading', { level: 2, name: 'Waiting for your opponent to join' }),
    ).toBeTruthy();

    const guestRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame initialRoomCode={createdCode} onlineTransport={transport} />
      </I18nextProvider>,
    );
    const guest = within(guestRender.container);

    // Invited player sees only Join room + profile editor and cannot see Create room or the board yet.
    expect(guest.getByText(`Room ${createdCode}`)).toBeTruthy();
    expect(guest.getByRole('button', { name: 'Join room' })).toBeTruthy();
    expect(guest.queryByRole('button', { name: 'Create online room' })).toBeNull();
    expect(guest.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();
    expect(guest.queryByRole('complementary', { name: 'Game scoreboard and history' })).toBeNull();

    fireEvent.change(guest.getByRole('textbox', { name: /Your online profile/ }), {
      target: { value: 'Ana' },
    });
    fireEvent.change(guest.getByLabelText('Custom color for Your online profile'), {
      target: { value: '#123456' },
    });

    await act(async () => {
      fireEvent.click(guest.getByRole('button', { name: 'Join room' }));
      await Promise.resolve();
    });

    expect(guest.queryByRole('button', { name: 'Join room' })).toBeNull();
    expect(host.getByRole('status').textContent).toBe('Your turn · Kyle (X)');
    expect(guest.getByRole('status').textContent).toBe('Waiting for opponent · Kyle (X)…');

    // Active game removes the top You/Opponent name cards, places Leave room in the top-right bar
    // above the aligned board and scoreboard panels, and keeps the local player's name at the bottom center of the board card.
    expect(host.queryByLabelText('Players in this match')).toBeNull();
    expect(host.queryByText('Opponent')).toBeNull();
    const hostBoard = host.getByRole('grid', { name: 'Tic Tac Toe board' });
    const guestBoard = guest.getByRole('grid', { name: 'Tic Tac Toe board' });
    const hostLocalPlayer = host.getByText('Kyle', { selector: '[data-local-player="true"] span' });
    const hostRestartButton = host.getByRole('button', { name: 'Restart round' });
    const hostRightPanel = host.getByRole('complementary', { name: 'Game scoreboard and history' });
    const hostLeaveButton = host.getByRole('button', { name: 'Leave room' });
    const hostScoreboardHeading = within(hostRightPanel).getByRole('heading', {
      level: 2,
      name: 'Scoreboard',
    });
    expect(hostLeaveButton.compareDocumentPosition(hostBoard)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(hostBoard.compareDocumentPosition(hostLocalPlayer)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(hostLocalPlayer.compareDocumentPosition(hostRestartButton)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(hostLeaveButton.compareDocumentPosition(hostScoreboardHeading)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(host.queryByRole('textbox', { name: /Your online profile/ })).toBeNull();
    expect(host.queryByRole('button', { name: 'Copy invite link' })).toBeNull();
    expect(host.queryByRole('button', { name: 'Undo move' })).toBeNull();
    expect(host.queryByText('Online room · Supabase Realtime')).toBeNull();
    expect(host.queryByText(`Room ${createdCode}`)).toBeNull();

    expect(guest.queryByLabelText('Players in this match')).toBeNull();
    expect(guest.queryByText('Opponent')).toBeNull();
    expect(guest.getByText('Ana', { selector: '[data-local-player="true"] span' })).toBeTruthy();
    expect(guest.queryByRole('button', { name: 'Copy invite link' })).toBeNull();
    expect(guest.queryByText('Online room · Supabase Realtime')).toBeNull();

    const hostA1 = within(hostBoard).getByRole('button', { name: 'Row 1, Column 1 (A1), empty' });
    hostA1.focus();
    fireEvent.keyDown(hostA1, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(
      within(hostBoard).getByRole('button', { name: 'Row 1, Column 2 (B1), empty' }),
    );

    // Play out a win for Kyle (X): A1, A2, B1, B2, C1
    await act(async () => {
      fireEvent.click(
        within(hostBoard).getByRole('button', { name: 'Row 1, Column 1 (A1), empty' }),
      );
    });
    const guestA1 = within(guestBoard).getByRole('button', {
      name: 'Row 1, Column 1 (A1), X by Kyle',
    });
    expect(guestA1.getAttribute('data-effect-nonce')).toBe('1');
    expect(guestA1.style.getPropertyValue('--tile-color')).toBe('#7c3aed');
    expect(guest.getByRole('status').textContent).toBe('Your turn · Ana (O)');

    await act(async () => {
      fireEvent.click(
        within(guestBoard).getByRole('button', { name: 'Row 2, Column 1 (A2), empty' }),
      );
    });
    await act(async () => {
      fireEvent.click(
        within(hostBoard).getByRole('button', { name: 'Row 1, Column 2 (B1), empty' }),
      );
    });
    await act(async () => {
      fireEvent.click(
        within(guestBoard).getByRole('button', { name: 'Row 2, Column 2 (B2), empty' }),
      );
    });
    await act(async () => {
      fireEvent.click(
        within(hostBoard).getByRole('button', { name: 'Row 1, Column 3 (C1), empty' }),
      );
    });

    expect(host.getByRole('status').textContent).toBe('Kyle (X) wins!');
    expect(guest.getByRole('status').textContent).toBe('Kyle (X) wins!');

    const c1 = within(hostBoard).getByRole('button', { name: 'Row 1, Column 3 (C1), X by Kyle' });
    expect(c1.getAttribute('data-effect-nonce')).toBe('5');
    expect(c1.getAttribute('data-winning-cell')).toBe('true');

    const rightPanel = host.getByRole('complementary', { name: 'Game scoreboard and history' });
    const roomOnlyNotice = within(rightPanel).getByRole('note');
    expect(roomOnlyNotice.textContent).toContain('This room only — not saved to a database.');
    expect(roomOnlyNotice.textContent).toContain(
      'The scoreboard and game history stay in this room only and reset once you leave.',
    );
    expect(within(rightPanel).getAllByText('This room only')).toHaveLength(2);
    const moveTable = within(rightPanel).getByRole('table', {
      name: 'Move-by-move history of the active Tic Tac Toe round',
    });
    expect(within(moveTable).getAllByRole('row')).toHaveLength(6);

    const matchTable = within(rightPanel).getByRole('table', {
      name: 'Completed Tic Tac Toe games and winners',
    });
    const matchRows = within(matchTable).getAllByRole('row');
    expect(matchRows).toHaveLength(2);
    expect(matchRows[1]?.textContent).toContain('Online');
    expect(matchRows[1]?.textContent).toContain('Kyle');
    expect(matchRows[1]?.textContent).toContain('5');

    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Play again' }));
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      within(rightPanel).getByText('Select any tile on the board to record the first move.'),
    ).toBeTruthy();

    fireEvent.click(within(rightPanel).getByRole('button', { name: 'Clear history' }));
    expect(
      within(rightPanel).getByText(
        'Finish a round to record its result for this room only (nothing is saved to a database).',
      ),
    ).toBeTruthy();

    // Clicking Leave room asks for confirmation before disconnecting.
    fireEvent.click(guest.getByRole('button', { name: 'Leave room' }));
    const leaveDialog = screen.getByRole('dialog', { name: 'Leave this room?' });
    expect(leaveDialog.textContent).toContain(
      'This room’s scoreboard and game history will be cleared and are not saved to a database.',
    );
    expect(document.activeElement).toBe(
      within(leaveDialog).getByRole('button', { name: 'Stay in room' }),
    );

    // Cancelling keeps both players in the active match.
    fireEvent.click(within(leaveDialog).getByRole('button', { name: 'Stay in room' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(guest.getByRole('grid', { name: 'Tic Tac Toe board' })).toBeTruthy();

    // Confirming disconnects the guest and returns the host to the waiting room.
    fireEvent.click(guest.getByRole('button', { name: 'Leave room' }));
    const confirmedLeaveDialog = screen.getByRole('dialog', { name: 'Leave this room?' });
    await act(async () => {
      fireEvent.click(within(confirmedLeaveDialog).getByRole('button', { name: 'Leave room' }));
      await Promise.resolve();
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(guest.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();
    expect(guest.getByRole('button', { name: 'Create online room' })).toBeTruthy();

    // Host returns to waiting room once opponent leaves.
    expect(host.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();
    expect(
      host.getByRole('heading', { level: 2, name: 'Waiting for your opponent to join' }),
    ).toBeTruthy();
  });

  it('asks for confirmation before leaving the waiting room or restarting an active round', async () => {
    stubStartingMarkSequence(['X', 'O']);
    const transport = createMemoryOnlineTransport();

    const hostRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );
    const host = within(hostRender.container);

    fireEvent.change(host.getByRole('textbox', { name: /Your online profile/ }), {
      target: { value: 'Kyle' },
    });

    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Create online room' }));
      await Promise.resolve();
    });

    const createdCode =
      host.getByText(/^Room [A-Z0-9]{6}$/).textContent?.replace('Room ', '') ?? '';

    // Waiting room Leave room shows confirmation dialog and can be dismissed with Escape.
    fireEvent.click(host.getByRole('button', { name: 'Leave room' }));
    const waitingLeaveDialog = screen.getByRole('dialog', { name: 'Leave this room?' });
    expect(waitingLeaveDialog.textContent).toContain(`You will leave room ${createdCode}`);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      host.getByRole('heading', { level: 2, name: 'Waiting for your opponent to join' }),
    ).toBeTruthy();

    // Guest joins so both players enter an active match.
    const guestRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame initialRoomCode={createdCode} onlineTransport={transport} />
      </I18nextProvider>,
    );
    const guest = within(guestRender.container);
    fireEvent.change(guest.getByRole('textbox', { name: /Your online profile/ }), {
      target: { value: 'Ana' },
    });
    await act(async () => {
      fireEvent.click(guest.getByRole('button', { name: 'Join room' }));
      await Promise.resolve();
    });

    const hostBoard = host.getByRole('grid', { name: 'Tic Tac Toe board' });
    const guestBoard = guest.getByRole('grid', { name: 'Tic Tac Toe board' });

    await act(async () => {
      fireEvent.click(
        within(hostBoard).getByRole('button', { name: 'Row 1, Column 1 (A1), empty' }),
      );
    });
    expect(
      within(guestBoard).getByRole('button', { name: 'Row 1, Column 1 (A1), X by Kyle' }),
    ).toBeTruthy();

    // Clicking Restart round opens confirmation dialog; cancelling keeps the move on the board.
    fireEvent.click(host.getByRole('button', { name: 'Restart round' }));
    const restartDialog = screen.getByRole('dialog', { name: 'Restart this round?' });
    expect(document.activeElement).toBe(
      within(restartDialog).getByRole('button', { name: 'Keep playing' }),
    );
    fireEvent.click(within(restartDialog).getByRole('button', { name: 'Keep playing' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      within(hostBoard).getByRole('button', { name: 'Row 1, Column 1 (A1), X by Kyle' }),
    ).toBeTruthy();

    // Confirming Restart round clears the board for both players and draws a new starting turn.
    fireEvent.click(host.getByRole('button', { name: 'Restart round' }));
    const confirmedRestartDialog = screen.getByRole('dialog', { name: 'Restart this round?' });
    await act(async () => {
      fireEvent.click(
        within(confirmedRestartDialog).getByRole('button', { name: 'Restart round' }),
      );
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      within(hostBoard).getByRole('button', { name: 'Row 1, Column 1 (A1), empty' }),
    ).toBeTruthy();
    expect(
      within(guestBoard).getByRole('button', { name: 'Row 1, Column 1 (A1), empty' }),
    ).toBeTruthy();
    expect(guest.getByRole('status').textContent).toBe('Your turn · Ana (O)');
  });

  it('gives the first turn to the joining player when the random starting draw selects O', async () => {
    stubStartingMarkSequence(['O']);
    const transport = createMemoryOnlineTransport();

    const hostRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );
    const host = within(hostRender.container);

    fireEvent.change(host.getByRole('textbox', { name: /Your online profile/ }), {
      target: { value: 'Kyle' },
    });

    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Create online room' }));
      await Promise.resolve();
    });

    const createdCode =
      host.getByText(/^Room [A-Z0-9]{6}$/).textContent?.replace('Room ', '') ?? '';

    const guestRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame initialRoomCode={createdCode} onlineTransport={transport} />
      </I18nextProvider>,
    );
    const guest = within(guestRender.container);

    fireEvent.change(guest.getByRole('textbox', { name: /Your online profile/ }), {
      target: { value: 'Ana' },
    });

    await act(async () => {
      fireEvent.click(guest.getByRole('button', { name: 'Join room' }));
      await Promise.resolve();
    });

    // Guest (O) gets the first turn instead of the room creator (Kyle / X).
    expect(host.getByRole('status').textContent).toBe('Waiting for opponent · Ana (O)…');
    expect(guest.getByRole('status').textContent).toBe('Your turn · Ana (O)');
    expect(host.getByText('Kyle', { selector: '[data-local-player="true"] span' })).toBeTruthy();
    expect(guest.getByText('Ana', { selector: '[data-local-player="true"] span' })).toBeTruthy();

    const hostBoard = host.getByRole('grid', { name: 'Tic Tac Toe board' });
    const guestBoard = guest.getByRole('grid', { name: 'Tic Tac Toe board' });

    // Host clicking a tile while waiting has no effect.
    const hostA1 = within(hostBoard).getByRole('button', { name: 'Row 1, Column 1 (A1), empty' });
    expect(hostA1.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(hostA1);
    expect(
      within(hostBoard).getByRole('button', { name: 'Row 1, Column 1 (A1), empty' }),
    ).toBeTruthy();

    // Guest makes the opening O move and turn passes to host (X).
    await act(async () => {
      fireEvent.click(
        within(guestBoard).getByRole('button', { name: 'Row 1, Column 1 (A1), empty' }),
      );
    });
    expect(
      within(hostBoard).getByRole('button', { name: 'Row 1, Column 1 (A1), O by Ana' }),
    ).toBeTruthy();
    expect(host.getByRole('status').textContent).toBe('Your turn · Kyle (X)');
    expect(guest.getByRole('status').textContent).toBe('Waiting for opponent · Kyle (X)…');
  });

  it('keeps the board hidden and displays a recoverable error when a third player joins a full room', async () => {
    const transport = createMemoryOnlineTransport();

    const hostRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );
    const host = within(hostRender.container);

    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Create online room' }));
      await Promise.resolve();
    });
    const createdCode =
      host.getByText(/^Room [A-Z0-9]{6}$/).textContent?.replace('Room ', '') ?? '';

    const guestRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame initialRoomCode={createdCode} onlineTransport={transport} />
      </I18nextProvider>,
    );
    const guest = within(guestRender.container);
    await act(async () => {
      fireEvent.click(guest.getByRole('button', { name: 'Join room' }));
      await Promise.resolve();
    });

    const thirdRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame initialRoomCode={createdCode} onlineTransport={transport} />
      </I18nextProvider>,
    );
    const third = within(thirdRender.container);
    await act(async () => {
      fireEvent.click(third.getByRole('button', { name: 'Join room' }));
      await Promise.resolve();
    });

    expect(third.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();
    expect(third.getByRole('alert').textContent).toContain(
      'This room already has two players connected.',
    );
    expect(third.queryByRole('button', { name: 'Copy invite link' })).toBeNull();

    await act(async () => {
      fireEvent.click(third.getByRole('button', { name: 'Leave room' }));
    });
    expect(third.getByRole('button', { name: 'Create online room' })).toBeTruthy();
  });

  it('rejects joining a room that has not been created by a host', async () => {
    const transport = createMemoryOnlineTransport();

    render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame initialRoomCode="FAKE99" onlineTransport={transport} />
      </I18nextProvider>,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Join room' }));
      await Promise.resolve();
    });

    expect(screen.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Copy invite link' })).toBeNull();
    expect(
      screen.queryByRole('heading', { level: 2, name: 'Waiting for your opponent to join' }),
    ).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain(
      'This room does not exist or has no active host.',
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Leave room' }));
    });
    expect(screen.getByRole('button', { name: 'Create online room' })).toBeTruthy();
  });

  it('stays in the waiting room when the host reloads the page with the same ?room= code', async () => {
    const transport = createMemoryOnlineTransport();

    const firstRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Create online room' }));
      await Promise.resolve();
    });

    const createdCode =
      screen.getByText(/^Room [A-Z0-9]{6}$/).textContent?.replace('Room ', '') ?? '';

    firstRender.unmount();

    render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame initialRoomCode={createdCode} onlineTransport={transport} />
      </I18nextProvider>,
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.queryByRole('button', { name: 'Create online room' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Join room' })).toBeNull();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Waiting for your opponent to join' }),
    ).toBeTruthy();
    expect(screen.getByText(`Room ${createdCode}`)).toBeTruthy();
  });

  it('lets players edit their name and color via popup in the waiting room and during an active game with live sync', async () => {
    stubStartingMarkSequence(['X']);
    const transport = createMemoryOnlineTransport();

    const hostRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );
    const host = within(hostRender.container);

    fireEvent.change(host.getByRole('textbox', { name: /Your online profile/ }), {
      target: { value: 'Kyle' },
    });

    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Create online room' }));
      await Promise.resolve();
    });

    const createdCode =
      host.getByText(/^Room [A-Z0-9]{6}$/).textContent?.replace('Room ', '') ?? '';

    // Host can change name and color via popup dialog while waiting in the room without expanding the card.
    const waitingProfileButton = host.getByRole('button', { name: 'Edit profile' });
    expect(waitingProfileButton.getAttribute('aria-haspopup')).toBe('dialog');
    fireEvent.click(waitingProfileButton);
    const waitingProfileDialog = screen.getByRole('dialog', { name: 'Edit your profile' });
    expect(host.queryByRole('group', { name: 'Preset colors for Kyle' })).toBeNull();

    await act(async () => {
      fireEvent.change(within(waitingProfileDialog).getByRole('textbox', { name: 'Player name' }), {
        target: { value: 'Kylo' },
      });
      fireEvent.click(
        within(
          within(waitingProfileDialog).getByRole('group', { name: 'Preset colors for Kylo' }),
        ).getByRole('button', { name: 'Cobalt' }),
      );
      await Promise.resolve();
    });
    fireEvent.click(within(waitingProfileDialog).getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    const guestRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame initialRoomCode={createdCode} onlineTransport={transport} />
      </I18nextProvider>,
    );
    const guest = within(guestRender.container);
    fireEvent.change(guest.getByRole('textbox', { name: /Your online profile/ }), {
      target: { value: 'Ana' },
    });

    await act(async () => {
      fireEvent.click(guest.getByRole('button', { name: 'Join room' }));
      await Promise.resolve();
    });

    const hostBoard = host.getByRole('grid', { name: 'Tic Tac Toe board' });
    const guestBoard = guest.getByRole('grid', { name: 'Tic Tac Toe board' });

    // Host makes a move; both boards render the updated name and Cobalt color chosen in the waiting room.
    await act(async () => {
      fireEvent.click(
        within(hostBoard).getByRole('button', { name: 'Row 1, Column 1 (A1), empty' }),
      );
    });
    expect(
      within(guestBoard)
        .getByRole('button', { name: 'Row 1, Column 1 (A1), X by Kylo' })
        .style.getPropertyValue('--tile-color'),
    ).toBe('#2563eb');

    // Host changes name and color mid-game via popup; both host and guest views update immediately.
    const hostProfileButton = host.getByRole('button', { name: 'Edit profile' });
    expect(hostProfileButton.getAttribute('aria-haspopup')).toBe('dialog');
    fireEvent.click(hostProfileButton);
    const hostProfileDialog = screen.getByRole('dialog', { name: 'Edit your profile' });
    expect(host.queryByRole('group', { name: 'Preset colors for Kylo' })).toBeNull();

    await act(async () => {
      fireEvent.change(within(hostProfileDialog).getByRole('textbox', { name: 'Player name' }), {
        target: { value: 'Marco' },
      });
      fireEvent.click(
        within(
          within(hostProfileDialog).getByRole('group', { name: 'Preset colors for Marco' }),
        ).getByRole('button', { name: 'Rose' }),
      );
      await Promise.resolve();
    });

    expect(host.getByText('Marco', { selector: '[data-local-player="true"] span' })).toBeTruthy();
    expect(
      within(hostBoard)
        .getByRole('button', { name: 'Row 1, Column 1 (A1), X by Marco' })
        .style.getPropertyValue('--tile-color'),
    ).toBe('#e11d48');
    expect(
      within(guestBoard)
        .getByRole('button', { name: 'Row 1, Column 1 (A1), X by Marco' })
        .style.getPropertyValue('--tile-color'),
    ).toBe('#e11d48');

    // Pressing Escape dismisses the profile editor popup cleanly.
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    // Guest makes a move and updates name + custom color mid-game via popup; host sees the live update.
    await act(async () => {
      fireEvent.click(
        within(guestBoard).getByRole('button', { name: 'Row 2, Column 1 (A2), empty' }),
      );
    });
    fireEvent.click(guest.getByRole('button', { name: 'Edit profile' }));
    const guestProfileDialog = screen.getByRole('dialog', { name: 'Edit your profile' });
    await act(async () => {
      fireEvent.change(within(guestProfileDialog).getByRole('textbox', { name: 'Player name' }), {
        target: { value: 'Lia' },
      });
      fireEvent.change(within(guestProfileDialog).getByLabelText('Custom color for Lia'), {
        target: { value: '#123456' },
      });
      await Promise.resolve();
    });
    fireEvent.click(within(guestProfileDialog).getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    expect(guest.getByText('Lia', { selector: '[data-local-player="true"] span' })).toBeTruthy();
    expect(
      within(guestBoard)
        .getByRole('button', { name: 'Row 2, Column 1 (A2), O by Lia' })
        .style.getPropertyValue('--tile-color'),
    ).toBe('#123456');
    expect(
      within(hostBoard)
        .getByRole('button', { name: 'Row 2, Column 1 (A2), O by Lia' })
        .style.getPropertyValue('--tile-color'),
    ).toBe('#123456');
  });

  it('allows joining a room via popup dialog by entering a room code or pasting an invite link', async () => {
    stubStartingMarkSequence(['X', 'X']);
    const transport = createMemoryOnlineTransport();

    const hostRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );
    const host = within(hostRender.container);

    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Create online room' }));
      await Promise.resolve();
    });
    const createdCode =
      host.getByText(/^Room [A-Z0-9]{6}$/).textContent?.replace('Room ', '') ?? '';

    // Guest opens the Join room popup dialog (no inline room-code input in the setup card).
    const guestRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );
    const guest = within(guestRender.container);

    expect(guest.queryByRole('textbox', { name: 'Join with room code or invite link' })).toBeNull();
    fireEvent.click(guest.getByRole('button', { name: 'Join room' }));
    const joinDialog = screen.getByRole('dialog', { name: 'Join a room' });
    const joinInput = within(joinDialog).getByRole('textbox', {
      name: 'Join with room code or invite link',
    });
    expect(document.activeElement).toBe(joinInput);

    // Invalid input shows validation alert inside the dialog without closing it.
    fireEvent.change(joinInput, { target: { value: '!' } });
    fireEvent.click(within(joinDialog).getByRole('button', { name: 'Join room' }));
    expect(within(joinDialog).getByRole('alert').textContent).toContain(
      'Enter a valid 4–12 character room code or paste a valid room invite link.',
    );

    // Cancelling closes the dialog and clears the validation alert.
    fireEvent.click(within(joinDialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(guest.queryByRole('alert')).toBeNull();

    // Reopening and entering the room code connects both players to the active board.
    fireEvent.click(guest.getByRole('button', { name: 'Join room' }));
    const codeDialog = screen.getByRole('dialog', { name: 'Join a room' });
    fireEvent.change(
      within(codeDialog).getByRole('textbox', { name: 'Join with room code or invite link' }),
      { target: { value: createdCode.toLowerCase() } },
    );
    await act(async () => {
      fireEvent.click(within(codeDialog).getByRole('button', { name: 'Join room' }));
      await Promise.resolve();
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(guest.getByRole('grid', { name: 'Tic Tac Toe board' })).toBeTruthy();

    // Guest leaves, then rejoins via the popup by pasting a full ?room= invite link.
    fireEvent.click(guest.getByRole('button', { name: 'Leave room' }));
    const leaveDialog = screen.getByRole('dialog', { name: 'Leave this room?' });
    await act(async () => {
      fireEvent.click(within(leaveDialog).getByRole('button', { name: 'Leave room' }));
      await Promise.resolve();
    });

    fireEvent.click(guest.getByRole('button', { name: 'Join room' }));
    const linkDialog = screen.getByRole('dialog', { name: 'Join a room' });
    fireEvent.change(
      within(linkDialog).getByRole('textbox', { name: 'Join with room code or invite link' }),
      { target: { value: `https://example.com/tic-tac-toe?room=${createdCode}` } },
    );
    await act(async () => {
      fireEvent.click(within(linkDialog).getByRole('button', { name: 'Join room' }));
      await Promise.resolve();
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(guest.getByRole('grid', { name: 'Tic Tac Toe board' })).toBeTruthy();
  });

  it('shows a reconnect button on room connection errors and reconnects when clicked', async () => {
    const baseTransport = createMemoryOnlineTransport();
    let failNextGuestConnect = true;
    const flakyTransport: OnlineRoomTransport = {
      isConfigured: () => true,
      connect: (params) => {
        if (params.localParticipant.rolePreference === 'guest' && failNextGuestConnect) {
          failNextGuestConnect = false;
          queueMicrotask(() => params.handlers.onError('channel_error'));
          return {
            trackPresence: async () => undefined,
            sendMove: async () => undefined,
            sendNewRound: async () => undefined,
            sendProfileUpdate: async () => undefined,
            sendSnapshot: async () => undefined,
            sendSnapshotRequest: async () => undefined,
            disconnect: async () => undefined,
          };
        }
        return baseTransport.connect(params);
      },
    };

    const hostRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={flakyTransport} />
      </I18nextProvider>,
    );
    const host = within(hostRender.container);

    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Create online room' }));
      await Promise.resolve();
    });
    const createdCode =
      host.getByText(/^Room [A-Z0-9]{6}$/).textContent?.replace('Room ', '') ?? '';

    const guestRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame initialRoomCode={createdCode} onlineTransport={flakyTransport} />
      </I18nextProvider>,
    );
    const guest = within(guestRender.container);

    await act(async () => {
      fireEvent.click(guest.getByRole('button', { name: 'Join room' }));
      await Promise.resolve();
    });

    expect(
      guest.getByRole('heading', { level: 2, name: 'Unable to connect to room' }),
    ).toBeTruthy();
    expect(guest.getByRole('alert').textContent).toContain('Unable to reach Supabase Realtime.');
    const reconnectButton = guest.getByRole('button', { name: 'Reconnect' });
    expect(reconnectButton).toBeTruthy();

    await act(async () => {
      fireEvent.click(reconnectButton);
      await Promise.resolve();
    });

    expect(
      guest.queryByRole('heading', { level: 2, name: 'Unable to connect to room' }),
    ).toBeNull();
    expect(guest.getByRole('grid', { name: 'Tic Tac Toe board' })).toBeTruthy();
    expect(host.getByRole('grid', { name: 'Tic Tac Toe board' })).toBeTruthy();
  });

  it('lists public waiting rooms below the online room card, hides private rooms, and removes full rooms when joined', async () => {
    stubStartingMarkSequence(['X']);
    const transport = createMemoryOnlineTransport();

    const browserRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );
    const browser = within(browserRender.container);

    await act(async () => {
      await Promise.resolve();
    });

    const createButton = browser.getByRole('button', { name: 'Create online room' });
    const joinButton = browser.getByRole('button', { name: 'Join room' });
    const availableHeading = browser.getByRole('heading', { level: 2, name: 'Available rooms' });
    expect(createButton.compareDocumentPosition(joinButton)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(joinButton.compareDocumentPosition(availableHeading)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(browser.getByText(/No public rooms open right now/)).toBeTruthy();

    // Private host creates an invite-only room: it must stay hidden from Available rooms.
    const privateHostRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );
    const privateHost = within(privateHostRender.container);
    fireEvent.change(privateHost.getByRole('textbox', { name: /Your online profile/ }), {
      target: { value: 'SecretHost' },
    });
    fireEvent.click(privateHost.getByRole('button', { name: 'Private (invite-only)' }));
    await act(async () => {
      fireEvent.click(privateHost.getByRole('button', { name: 'Create online room' }));
      await Promise.resolve();
    });
    const privateCode =
      privateHost.getByText(/^Room [A-Z0-9]{6}$/).textContent?.replace('Room ', '') ?? '';
    expect(browser.queryByText(`Room ${privateCode}`)).toBeNull();
    expect(browser.queryByText('SecretHost')).toBeNull();

    // Public host creates a public room: it appears live in Available rooms.
    const publicHostRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );
    const publicHost = within(publicHostRender.container);
    fireEvent.change(publicHost.getByRole('textbox', { name: /Your online profile/ }), {
      target: { value: 'Kyle' },
    });
    await act(async () => {
      fireEvent.click(publicHost.getByRole('button', { name: 'Create online room' }));
      await Promise.resolve();
    });
    const publicCode =
      publicHost.getByText(/^Room [A-Z0-9]{6}$/).textContent?.replace('Room ', '') ?? '';

    expect(browser.getByText('Kyle')).toBeTruthy();
    expect(browser.getByText(`Room ${publicCode}`)).toBeTruthy();
    expect(browser.getByText('1 open')).toBeTruthy();

    // Toggling the private host's room to Public while waiting lists it immediately too.
    await act(async () => {
      fireEvent.click(privateHost.getByRole('button', { name: 'Private (invite-only)' }));
      await Promise.resolve();
    });
    expect(browser.getByText('SecretHost')).toBeTruthy();
    expect(browser.getByText('2 open')).toBeTruthy();

    // Another observer confirms the public room disappears once the browser player joins it.
    const observerRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );
    const observer = within(observerRender.container);
    await act(async () => {
      await Promise.resolve();
    });
    expect(observer.getByText(`Room ${publicCode}`)).toBeTruthy();

    await act(async () => {
      fireEvent.click(browser.getByRole('button', { name: `Join Kyle in room ${publicCode}` }));
      await Promise.resolve();
    });

    expect(browser.getByRole('grid', { name: 'Tic Tac Toe board' })).toBeTruthy();
    expect(publicHost.getByRole('grid', { name: 'Tic Tac Toe board' })).toBeTruthy();
    expect(observer.queryByText(`Room ${publicCode}`)).toBeNull();
    expect(observer.getByText(`Room ${privateCode}`)).toBeTruthy();
  });

  it('triggers staggered tile reset effects for both players after restarting a round or clicking play again', async () => {
    stubStartingMarkSequence(['X', 'X', 'X']);
    const transport = createMemoryOnlineTransport();

    const hostRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );
    const host = within(hostRender.container);

    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Create online room' }));
      await Promise.resolve();
    });
    const roomCode = host.getByText(/^Room [A-Z0-9]{6}$/).textContent?.replace('Room ', '') ?? '';

    const guestRender = render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame initialRoomCode={roomCode} onlineTransport={transport} />
      </I18nextProvider>,
    );
    const guest = within(guestRender.container);

    await act(async () => {
      fireEvent.click(guest.getByRole('button', { name: 'Join room' }));
      await Promise.resolve();
    });

    const getBoardTiles = (container: HTMLElement) =>
      Array.from(container.querySelectorAll<HTMLButtonElement>('button[data-cell-code]'));

    // Initial board mount should not show reset tile effects.
    expect(getBoardTiles(hostRender.container)).toHaveLength(9);
    expect(hostRender.container.querySelectorAll('[data-reset-effect="true"]')).toHaveLength(0);
    expect(guestRender.container.querySelectorAll('[data-reset-effect="true"]')).toHaveLength(0);

    // Play one move, then confirm Restart round.
    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Row 1, Column 1 (A1), empty' }));
    });
    fireEvent.click(host.getByRole('button', { name: 'Restart round' }));
    const restartDialog = within(screen.getByRole('dialog', { name: 'Restart this round?' }));
    await act(async () => {
      fireEvent.click(restartDialog.getByRole('button', { name: 'Restart round' }));
      await Promise.resolve();
    });

    // Both host and guest tiles receive staggered diagonal wave reset effects.
    const hostTilesAfterRestart = getBoardTiles(hostRender.container);
    const guestTilesAfterRestart = getBoardTiles(guestRender.container);
    expect(
      hostTilesAfterRestart.every((tile) => tile.getAttribute('data-reset-nonce') === '1'),
    ).toBe(true);
    expect(
      guestTilesAfterRestart.every((tile) => tile.getAttribute('data-reset-nonce') === '1'),
    ).toBe(true);
    expect(hostRender.container.querySelectorAll('[data-reset-effect="true"]')).toHaveLength(9);
    expect(guestRender.container.querySelectorAll('[data-reset-effect="true"]')).toHaveLength(9);
    expect(hostTilesAfterRestart[0]?.style.getPropertyValue('--reset-delay')).toBe('0ms');
    expect(hostTilesAfterRestart[4]?.style.getPropertyValue('--reset-delay')).toBe('90ms');
    expect(hostTilesAfterRestart[8]?.style.getPropertyValue('--reset-delay')).toBe('180ms');

    // Placing a move clears the reset overlay and finishes a quick win for X.
    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Row 1, Column 1 (A1), empty' }));
    });
    expect(hostRender.container.querySelectorAll('[data-reset-effect="true"]')).toHaveLength(0);
    expect(guestRender.container.querySelectorAll('[data-reset-effect="true"]')).toHaveLength(0);

    await act(async () => {
      fireEvent.click(guest.getByRole('button', { name: 'Row 2, Column 1 (A2), empty' }));
    });
    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Row 1, Column 2 (B1), empty' }));
    });
    await act(async () => {
      fireEvent.click(guest.getByRole('button', { name: 'Row 2, Column 2 (B2), empty' }));
    });
    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Row 1, Column 3 (C1), empty' }));
    });

    // Clicking Play again triggers a fresh reset effect nonce for both players.
    await act(async () => {
      fireEvent.click(host.getByRole('button', { name: 'Play again' }));
      await Promise.resolve();
    });

    expect(
      getBoardTiles(hostRender.container).every(
        (tile) => tile.getAttribute('data-reset-nonce') === '2',
      ),
    ).toBe(true);
    expect(
      getBoardTiles(guestRender.container).every(
        (tile) => tile.getAttribute('data-reset-nonce') === '2',
      ),
    ).toBe(true);
    expect(hostRender.container.querySelectorAll('[data-reset-effect="true"]')).toHaveLength(9);
    expect(guestRender.container.querySelectorAll('[data-reset-effect="true"]')).toHaveLength(9);
  });
});
