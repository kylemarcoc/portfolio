import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PLAYER1_COLOR,
  DEFAULT_PLAYER2_COLOR,
  ONLINE_ROOM_CODE_ALPHABET,
  ONLINE_ROOM_CODE_LENGTH,
  PLAYER_NAME_MAX_LENGTH,
} from '../constants/game-config';
import {
  generateRoomCode,
  normalizeRoomCode,
  parseBroadcastMove,
  parseBroadcastNewRound,
  parseBroadcastProfile,
  parseBroadcastSnapshot,
  parsePresenceState,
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

  it('generates room codes strictly from the unambiguous alphabet', () => {
    const code = generateRoomCode();
    expect(code).toHaveLength(ONLINE_ROOM_CODE_LENGTH);
    for (const ch of code) {
      expect(ONLINE_ROOM_CODE_ALPHABET.includes(ch)).toBe(true);
    }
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
        },
      ],
      'c-spectator': [
        {
          clientId: 'c-spectator',
          rolePreference: 'guest',
          joinedAt: 300,
          name: 'Third',
          color: '#16a34a',
        },
      ],
      invalid: [{ nope: true }],
    });

    expect(participants).toHaveLength(3);
    const guestEntry = participants.find((entry) => entry.clientId === 'c-guest');
    const hostEntry = participants.find((entry) => entry.clientId === 'c-host');
    expect(guestEntry?.name).toHaveLength(PLAYER_NAME_MAX_LENGTH);
    expect(guestEntry?.color).toBe('#7c3aed');
    expect(hostEntry?.color).toBe(DEFAULT_PLAYER1_COLOR);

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

    // Reject wrong turn mark for moveNumber (move 2 must be O)
    expect(
      parseBroadcastMove({
        clientId: 'c-host',
        roundSeq: 1,
        moveNumber: 2,
        cellIndex: 0,
        mark: 'X',
        playerName: 'Kyle',
        playerColor: '#2563eb',
        playedAt: '2026-11-18T12:00:00.000Z',
        matchId: 'match-1',
      }),
    ).toBeNull();

    expect(parseBroadcastNewRound({ clientId: 'c-guest', nextRoundSeq: 2 })).toEqual({
      clientId: 'c-guest',
      nextRoundSeq: 2,
    });
    expect(parseBroadcastNewRound({ clientId: 'c-guest', nextRoundSeq: 1 })).toBeNull();

    expect(parseBroadcastProfile({ clientId: 'c-guest', name: 'Ana', color: 'invalid' })).toEqual({
      clientId: 'c-guest',
      name: 'Ana',
      color: DEFAULT_PLAYER2_COLOR,
    });

    const validSnapshot = parseBroadcastSnapshot({
      clientId: 'c-host',
      roundSeq: 2,
      board: ['X', null, null, null, null, null, null, null, null],
      moveLog: [
        {
          id: 1,
          moveNumber: 1,
          mark: 'X',
          playerRole: 'player1',
          playerName: 'Kyle',
          playerColor: '#0f766e',
          cellIndex: 0,
          cellCode: 'A1',
          boardAfter: ['X', null, null, null, null, null, null, null, null],
        },
      ],
    });
    expect(validSnapshot?.roundSeq).toBe(2);
    expect(validSnapshot?.moveLog).toHaveLength(1);
    expect(parseBroadcastSnapshot({ clientId: 'c-host', roundSeq: 1, board: [] })).toBeNull();
  });
});
