import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PLAYER1_COLOR,
  DEFAULT_PLAYER2_COLOR,
  ONLINE_ROOM_CODE_ALPHABET,
  ONLINE_ROOM_CODE_LENGTH,
  PLAYER_NAME_MAX_LENGTH,
} from '../constants/game-config';
import {
  extractRoomCode,
  generateRoomCode,
  normalizeRoomCode,
  parseBroadcastMove,
  parseBroadcastNewRound,
  parseBroadcastProfile,
  parseBroadcastSnapshot,
  parseLobbyPresenceState,
  parsePresenceState,
  pickRandomStartingMark,
  resolveSeatAssignments,
} from './online-protocol';

describe('online-protocol', () => {
  it('normalizes valid room codes and rejects invalid ones', () => {
    expect(normalizeRoomCode('  ab-cd 23  ')).toBe('ABCD23');
    expect(normalizeRoomCode('k7m9')).toBe('K7M9');
    expect(normalizeRoomCode('ab!')).toBeNull();
    expect(normalizeRoomCode('abc')).toBeNull();
    expect(normalizeRoomCode('a'.repeat(20))).toBeNull();
    expect(normalizeRoomCode(123)).toBeNull();
  });

  it('extracts room codes from direct codes and pasted ?room= invite links', () => {
    expect(extractRoomCode('k7m9p2')).toBe('K7M9P2');
    expect(extractRoomCode('  k7m-9p2  ')).toBe('K7M9P2');
    expect(extractRoomCode('https://example.com/tic-tac-toe?room=k7m9p2')).toBe('K7M9P2');
    expect(extractRoomCode('http://localhost:5173/tic-tac-toe?lang=en&room=ab-cd23')).toBe(
      'ABCD23',
    );
    expect(extractRoomCode('example.com/tic-tac-toe?room=K7M9P2')).toBe('K7M9P2');
    expect(extractRoomCode('/tic-tac-toe?room=K7M9P2')).toBe('K7M9P2');
    expect(extractRoomCode('?room=k7m9p2')).toBe('K7M9P2');
    expect(extractRoomCode('https://example.com/tic-tac-toe')).toBeNull();
    expect(extractRoomCode('not a link!')).toBeNull();
    expect(extractRoomCode('')).toBeNull();
  });

  it('generates room codes strictly from the unambiguous alphabet', () => {
    const code = generateRoomCode();
    expect(code).toHaveLength(ONLINE_ROOM_CODE_LENGTH);
    for (const ch of code) {
      expect(ONLINE_ROOM_CODE_ALPHABET.includes(ch)).toBe(true);
    }
  });

  it('picks a random starting mark uniformly between X and O', () => {
    expect(pickRandomStartingMark(() => 0.2)).toBe('X');
    expect(pickRandomStartingMark(() => 0.7)).toBe('O');
    expect(['X', 'O']).toContain(pickRandomStartingMark());
  });

  it('parses Presence entries and deterministically assigns host vs guest seats', () => {
    const participants = parsePresenceState({
      'c-guest': [
        {
          clientId: 'c-guest',
          rolePreference: 'guest',
          joinedAt: 100,
          name: 'Ana'.repeat(12),
          color: '#7C3AED',
        },
      ],
      'c-host': [
        {
          clientId: 'c-host',
          rolePreference: 'host',
          joinedAt: 200,
          name: 'Kyle',
          color: 'bad-hex',
          startingMark: 'O',
        },
      ],
      'c-spectator': [
        {
          clientId: 'c-spectator',
          rolePreference: 'guest',
          joinedAt: 300,
          name: 'Third',
          color: '#16a34a',
          startingMark: 'invalid',
        },
      ],
      invalid: [{ nope: true }],
    });

    expect(participants).toHaveLength(3);
    const guestEntry = participants.find((entry) => entry.clientId === 'c-guest');
    const hostEntry = participants.find((entry) => entry.clientId === 'c-host');
    const spectatorEntry = participants.find((entry) => entry.clientId === 'c-spectator');
    expect(guestEntry?.name).toHaveLength(PLAYER_NAME_MAX_LENGTH);
    expect(guestEntry?.color).toBe('#7c3aed');
    expect(hostEntry?.color).toBe(DEFAULT_PLAYER1_COLOR);
    expect(hostEntry?.startingMark).toBe('O');
    expect(spectatorEntry?.startingMark).toBeUndefined();

    // Host preference wins even if guest had an earlier joinedAt timestamp
    const asHost = resolveSeatAssignments(participants, 'c-host');
    expect(asHost.host?.clientId).toBe('c-host');
    expect(asHost.guest?.clientId).toBe('c-guest');
    expect(asHost.localSeat).toBe('player1');
    expect(asHost.isRoomFull).toBe(false);

    const asGuest = resolveSeatAssignments(participants, 'c-guest');
    expect(asGuest.localSeat).toBe('player2');
    expect(asGuest.isRoomFull).toBe(false);

    const asThird = resolveSeatAssignments(participants, 'c-spectator');
    expect(asThird.localSeat).toBeNull();
    expect(asThird.isRoomFull).toBe(true);
  });

  it('parses and sorts open public lobby rooms while rejecting malformed entries', () => {
    const rooms = parseLobbyPresenceState({
      'host-a': [
        {
          roomCode: 'k7m9p2',
          hostClientId: 'host-a',
          hostName: 'Kyle',
          hostColor: '#7C3AED',
          createdAt: 100,
        },
      ],
      'host-b': [
        {
          roomCode: 'ab-cd23',
          hostClientId: 'host-b',
          hostName: 'Ana'.repeat(12),
          hostColor: 'not-a-hex',
          createdAt: 250,
        },
      ],
      invalid: [
        { roomCode: '!!', hostClientId: 'host-bad', hostName: 'Bad', hostColor: '#000000' },
        { roomCode: 'WXYZ23', hostClientId: '', hostName: 'NoId', hostColor: '#000000' },
      ],
    });

    expect(rooms).toHaveLength(2);
    expect(rooms[0]).toEqual({
      roomCode: 'ABCD23',
      hostClientId: 'host-b',
      hostName: 'Ana'.repeat(12).slice(0, PLAYER_NAME_MAX_LENGTH),
      hostColor: DEFAULT_PLAYER1_COLOR,
      createdAt: 250,
    });
    expect(rooms[1]).toEqual({
      roomCode: 'K7M9P2',
      hostClientId: 'host-a',
      hostName: 'Kyle',
      hostColor: '#7c3aed',
      createdAt: 100,
    });
  });

  it('validates broadcast move, profile, new-round, and snapshot payloads from unknown', () => {
    expect(
      parseBroadcastMove({
        clientId: 'c-host',
        roundSeq: 1,
        moveNumber: 1,
        cellIndex: 4,
        mark: 'X',
        playerName: 'Kyle',
        playerColor: '#2563EB',
        playedAt: '2026-11-18T12:00:00.000Z',
        matchId: 'match-1',
      }),
    ).toEqual({
      clientId: 'c-host',
      roundSeq: 1,
      moveNumber: 1,
      cellIndex: 4,
      mark: 'X',
      playerName: 'Kyle',
      playerColor: '#2563eb',
      playedAt: '2026-11-18T12:00:00.000Z',
      matchId: 'match-1',
    });

    // Accept O opening move when O is selected as the random starting mark
    expect(
      parseBroadcastMove({
        clientId: 'c-guest',
        roundSeq: 1,
        moveNumber: 1,
        cellIndex: 0,
        mark: 'O',
        playerName: 'Ana',
        playerColor: '#0891b2',
        playedAt: '2026-11-18T12:00:00.000Z',
        matchId: 'match-1',
      }),
    ).toMatchObject({
      clientId: 'c-guest',
      moveNumber: 1,
      mark: 'O',
    });

    // Reject invalid mark value
    expect(
      parseBroadcastMove({
        clientId: 'c-host',
        roundSeq: 1,
        moveNumber: 2,
        cellIndex: 0,
        mark: 'Z',
        playerName: 'Kyle',
        playerColor: '#2563eb',
        playedAt: '2026-11-18T12:00:00.000Z',
        matchId: 'match-1',
      }),
    ).toBeNull();

    expect(
      parseBroadcastNewRound({ clientId: 'c-guest', nextRoundSeq: 2, startingMark: 'O' }),
    ).toEqual({
      clientId: 'c-guest',
      nextRoundSeq: 2,
      startingMark: 'O',
    });
    expect(
      parseBroadcastNewRound({ clientId: 'c-guest', nextRoundSeq: 1, startingMark: 'X' }),
    ).toBeNull();
    expect(parseBroadcastNewRound({ clientId: 'c-guest', nextRoundSeq: 2 })).toBeNull();

    expect(parseBroadcastProfile({ clientId: 'c-guest', name: 'Ana', color: 'invalid' })).toEqual({
      clientId: 'c-guest',
      name: 'Ana',
      color: DEFAULT_PLAYER2_COLOR,
    });

    const validSnapshot = parseBroadcastSnapshot({
      clientId: 'c-host',
      roundSeq: 2,
      startingMark: 'O',
      board: ['O', 'X', null, null, null, null, null, null, null],
      moveLog: [
        {
          id: 1,
          moveNumber: 1,
          mark: 'O',
          playerRole: 'player2',
          playerName: 'Ana',
          playerColor: '#0891b2',
          cellIndex: 0,
          cellCode: 'A1',
          boardAfter: ['O', null, null, null, null, null, null, null, null],
        },
        {
          id: 2,
          moveNumber: 2,
          mark: 'X',
          playerRole: 'player1',
          playerName: 'Kyle',
          playerColor: '#0f766e',
          cellIndex: 1,
          cellCode: 'B1',
          boardAfter: ['O', 'X', null, null, null, null, null, null, null],
        },
      ],
    });
    expect(validSnapshot?.roundSeq).toBe(2);
    expect(validSnapshot?.startingMark).toBe('O');
    expect(validSnapshot?.moveLog).toHaveLength(2);
    expect(
      parseBroadcastSnapshot({
        clientId: 'c-host',
        roundSeq: 2,
        startingMark: 'X',
        board: ['O', null, null, null, null, null, null, null, null],
        moveLog: [
          {
            id: 1,
            moveNumber: 1,
            mark: 'O',
            playerRole: 'player2',
            playerName: 'Ana',
            playerColor: '#0891b2',
            cellIndex: 0,
            cellCode: 'A1',
            boardAfter: ['O', null, null, null, null, null, null, null, null],
          },
        ],
      }),
    ).toBeNull();
    expect(parseBroadcastSnapshot({ clientId: 'c-host', roundSeq: 1, board: [] })).toBeNull();
  });
});
