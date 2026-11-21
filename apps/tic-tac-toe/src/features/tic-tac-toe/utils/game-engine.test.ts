import { describe, expect, it } from 'vitest';
import {
  createEmptyBoard,
  evaluateBoard,
  getAvailableCells,
  getCellPosition,
  getContrastTextColor,
  getTurnMark,
  getWinner,
  hexToRgba,
  isBoardFull,
  normalizeHexColor,
} from './game-engine';

describe('game-engine', () => {
  it('creates an empty 9-cell board and reports all cells available', () => {
    const board = createEmptyBoard();
    expect(board).toHaveLength(9);
    expect(board.every((cell) => cell === null)).toBe(true);
    expect(getAvailableCells(board)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(isBoardFull(board)).toBe(false);
    expect(evaluateBoard(board)).toEqual({ status: 'playing', winResult: null });
  });

  it('detects row, column, and diagonal wins and winning lines', () => {
    expect(getWinner(['X', 'X', 'X', null, 'O', 'O', null, null, null])).toEqual({
      winner: 'X',
      line: [0, 1, 2],
    });
    expect(getWinner(['X', 'O', null, 'X', 'O', null, null, 'O', 'X'])).toEqual({
      winner: 'O',
      line: [1, 4, 7],
    });
    expect(getWinner(['O', 'X', 'X', null, 'O', 'X', null, null, 'O'])).toEqual({
      winner: 'O',
      line: [0, 4, 8],
    });
    expect(getWinner(['O', null, 'X', null, 'X', 'O', 'X', null, null])).toEqual({
      winner: 'X',
      line: [2, 4, 6],
    });
  });

  it('distinguishes a draw from a win on a full 9-cell board', () => {
    const drawBoard = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'] as const;
    expect(evaluateBoard(drawBoard)).toEqual({ status: 'draw', winResult: null });

    const ninthMoveWin = ['X', 'O', 'X', 'O', 'X', 'O', 'O', 'X', 'X'] as const;
    expect(evaluateBoard(ninthMoveWin)).toEqual({
      status: 'won',
      winResult: { winner: 'X', line: [0, 4, 8] },
    });
  });

  it('computes turn marks and grid positions accurately', () => {
    expect(getTurnMark(0)).toBe('X');
    expect(getTurnMark(1)).toBe('O');
    expect(getTurnMark(4)).toBe('X');
    expect(getTurnMark(0, 'O')).toBe('O');
    expect(getTurnMark(1, 'O')).toBe('X');
    expect(getTurnMark(4, 'O')).toBe('O');

    expect(getCellPosition(0)).toEqual({ code: 'A1', row: 1, column: 1 });
    expect(getCellPosition(4)).toEqual({ code: 'B2', row: 2, column: 2 });
    expect(getCellPosition(8)).toEqual({ code: 'C3', row: 3, column: 3 });
  });

  it('normalizes hex colors, converts to rgba, and computes readable contrast', () => {
    expect(normalizeHexColor('  #2563EB ', '#000000')).toBe('#2563eb');
    expect(normalizeHexColor('red', '#0f766e')).toBe('#0f766e');
    expect(normalizeHexColor(null, '#0f766e')).toBe('#0f766e');

    expect(hexToRgba('#2563eb', 0.5)).toBe('rgba(37, 99, 235, 0.5)');
    expect(hexToRgba('bad', 0.5)).toBe('rgba(15, 118, 110, 0.5)');

    expect(getContrastTextColor('#0f766e')).toBe('#ffffff');
    expect(getContrastTextColor('#facc15')).toBe('#101815');
  });
});
