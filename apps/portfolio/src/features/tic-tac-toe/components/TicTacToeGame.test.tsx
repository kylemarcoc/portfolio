import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createInstance } from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { OnlineRoomHandlers, OnlineRoomTransport } from '../api/supabase-realtime';
import type { OnlineParticipant } from '../types/tic-tac-toe.types';
import { TicTacToeGame } from './TicTacToeGame';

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
            eyebrow: 'Interactive Arcade',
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
              createPrompt: 'Customize your profile, then create an online room.',
              createRoom: 'Create online room',
              joinPrompt: 'Customize your profile, then join this room.',
              roomCodeLabel: 'Join with room code',
              roomCodePlaceholder: 'e.g. K7M9P2',
              joinRoom: 'Join room',
              roomBadge: 'Room {{code}}',
              copyLink: 'Copy invite link',
              copiedLink: 'Invite link copied!',
              leaveRoom: 'Leave room',
              statusIdle: 'Create an online room to start playing',
              statusConnecting: 'Connecting to room {{code}}…',
              statusWaitingOpponent: 'Waiting for opponent in room {{code}}…',
              statusConnected: 'Connected · 2 players in room',
              yourTurn: 'Your turn · {{player}} ({{mark}})',
              opponentTurn: 'Waiting for {{player}} ({{mark}})…',
              errors: {
                missing_config: 'Supabase Realtime is not configured.',
                invalid_room_code: 'Enter a valid 4–12 character room code.',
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
              restartRound: 'Restart round',
              playAgain: 'Play again',
            },
            scoreboard: {
              title: 'Scoreboard',
              totalMatches: '{{count}} games',
              draws: 'Draws',
            },
            history: {
              panelAria: 'Game scoreboard and history',
              moveLogTitle: 'Current game moves',
              moveLogCaption: 'Move-by-move history of the active Tic Tac Toe round',
              moveLogEmpty: 'Select any tile on the board to record the first move.',
              matchHistoryTitle: 'Game history',
              matchHistoryCaption: 'Completed Tic Tac Toe games and winners',
              matchHistoryEmpty: 'Finish a round to save its result in the game history table.',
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
    handlers: OnlineRoomHandlers;
  }

  const rooms = new Map<string, Map<string, PeerEntry>>();
  const broadcastPresence = (roomCode: string) => {
    const room = rooms.get(roomCode);
    if (!room) return;
    const participants = [...room.values()].map((entry) => entry.participant);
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
        handlers,
      };
      room.set(localParticipant.clientId, entry);
      queueMicrotask(() => {
        if (rooms.get(roomCode)?.has(localParticipant.clientId)) {
          handlers.onSubscribed();
          broadcastPresence(roomCode);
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
          peers.delete(localParticipant.clientId);
          broadcastPresence(roomCode);
        },
      };
    },
  };
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('TicTacToeGame', () => {
  it('shows only create online room, sound toggle, and profile editor initially without revealing the game board', async () => {
    const transport = createMemoryOnlineTransport();

    render(
      <I18nextProvider i18n={createTestI18n()}>
        <TicTacToeGame onlineTransport={transport} />
      </I18nextProvider>,
    );

    expect(screen.queryByRole('button', { name: 'Single player' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Multiplayer' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'AI difficulty' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Join room' })).toBeNull();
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
    expect(screen.getByRole('grid', { name: 'Tic Tac Toe board' })).toBeTruthy();
    expect(screen.getByRole('complementary', { name: 'Game scoreboard and history' })).toBeTruthy();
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

  it('shows join room and profile editor on invitation links, reveals tiles after joining, and plays a synced match', async () => {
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
    expect(guest.getByRole('status').textContent).toBe('Waiting for Kyle (X)…');

    const hostBoard = host.getByRole('grid', { name: 'Tic Tac Toe board' });
    const guestBoard = guest.getByRole('grid', { name: 'Tic Tac Toe board' });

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
    expect(
      within(rightPanel).getByText('Select any tile on the board to record the first move.'),
    ).toBeTruthy();

    fireEvent.click(within(rightPanel).getByRole('button', { name: 'Clear history' }));
    expect(
      within(rightPanel).getByText('Finish a round to save its result in the game history table.'),
    ).toBeTruthy();

    await act(async () => {
      fireEvent.click(guest.getByRole('button', { name: 'Leave room' }));
    });
    expect(guest.queryByRole('grid', { name: 'Tic Tac Toe board' })).toBeNull();
    expect(guest.getByRole('button', { name: 'Create online room' })).toBeTruthy();
  });
});
