import { describe, expect, it } from 'vitest';
import type { BoardState, PlayerMark } from '../types/tic-tac-toe.types';
import { chooseBotMove } from './bot-ai';
import { createEmptyBoard, getAvailableCells, getWinner } from './game-engine';

function assertHardNeverLoses(board: BoardState, turn: PlayerMark, botMark: PlayerMark): void {
  const win = getWinner(board);
  if (win !== null) {
    expect(win.winner).not.toBe(botMark === 'X' ? 'O' : 'X');
    return;
  }

  const available = getAvailableCells(board);
  if (available.length === 0) {
    return;
  }

  if (turn === botMark) {
    const move = chooseBotMove(board, botMark, 'hard', () => 0);
    expect(move).not.toBeNull();
    if (move === null) return;
    const nextBoard = [...board];
    nextBoard[move] = botMark;
    assertHardNeverLoses(nextBoard, botMark === 'X' ? 'O' : 'X', botMark);
    return;
  }

  for (const humanMove of available) {
    const nextBoard = [...board];
    nextBoard[humanMove] = turn;
    assertHardNeverLoses(nextBoard, botMark, botMark);
  }
}

describe('bot-ai', () => {
  it('returns null on full or already won boards', () => {
    expect(
      chooseBotMove(['X', 'X', 'X', 'O', 'O', null, null, null, null], 'O', 'hard'),
    ).toBeNull();
    expect(chooseBotMove(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'], 'O', 'easy')).toBeNull();
  });

  it('easy mode picks an available cell deterministically with injected randomFn', () => {
    const board: BoardState = ['X', null, 'O', null, 'X', null, null, null, null];
    expect(chooseBotMove(board, 'O', 'easy', () => 0)).toBe(1);
    expect(chooseBotMove(board, 'O', 'easy', () => 0.99)).toBe(8);
  });

  it('medium mode takes an immediate win before blocking or playing randomly', () => {
    // O can win immediately at index 2, even though X threatens at index 6.
    const board: BoardState = ['O', 'O', null, 'X', null, null, null, 'X', 'X'];
    expect(chooseBotMove(board, 'O', 'medium', () => 0.5)).toBe(2);
  });

  it('medium mode blocks an immediate opponent winning threat', () => {
    const board: BoardState = ['X', 'X', null, null, 'O', null, null, null, null];
    expect(chooseBotMove(board, 'O', 'medium', () => 0.5)).toBe(2);
  });

  it('medium mode falls back to random open cell when there is no immediate win or threat', () => {
    const board: BoardState = ['X', null, null, null, null, null, null, null, null];
    expect(chooseBotMove(board, 'O', 'medium', () => 0)).toBe(1);
  });

  it('hard mode prefers faster wins and blocks immediate threats', () => {
    const winNow: BoardState = ['O', 'O', null, 'X', 'X', null, null, null, null];
    expect(chooseBotMove(winNow, 'O', 'hard', () => 0)).toBe(2);

    const blockTrap: BoardState = ['X', null, null, null, 'X', null, null, null, null];
    expect(chooseBotMove(blockTrap, 'O', 'hard', () => 0)).toBe(8);
  });

  it('hard mode is unbeatable against every possible human move sequence', () => {
    // Exhaustively check all human openings when human plays X first and bot plays O.
    assertHardNeverLoses(createEmptyBoard(), 'X', 'O');
  });
});
