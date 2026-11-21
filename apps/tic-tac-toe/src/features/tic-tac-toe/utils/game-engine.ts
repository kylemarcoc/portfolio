import { CELL_CODES, WINNING_LINES } from '../constants/game-config';
import type { BoardState, GameStatus, PlayerMark, WinResult } from '../types/tic-tac-toe.types';

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

/** Creates a fresh empty 3x3 board. */
export function createEmptyBoard(): BoardState {
  return Array<null>(9).fill(null);
}

/** Checks whether the board has a three-in-a-row winner and returns the winning line. */
export function getWinner(board: BoardState): WinResult | null {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    const mark = board[a];
    if (mark !== null && mark === board[b] && mark === board[c]) {
      return { winner: mark, line };
    }
  }
  return null;
}

/** Returns indices of all unoccupied cells on the board. */
export function getAvailableCells(board: BoardState): number[] {
  const available: number[] = [];
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] === null) {
      available.push(index);
    }
  }
  return available;
}

/** Determines whether the board is completely filled. */
export function isBoardFull(board: BoardState): boolean {
  return board.every((cell) => cell !== null);
}

/** Computes overall game status and winning line from the current board. */
export function evaluateBoard(board: BoardState): {
  status: GameStatus;
  winResult: WinResult | null;
} {
  const winResult = getWinner(board);
  if (winResult !== null) {
    return { status: 'won', winResult };
  }
  if (isBoardFull(board)) {
    return { status: 'draw', winResult: null };
  }
  return { status: 'playing', winResult: null };
}

/** Returns the next mark for the active turn based on move count and round starting mark. */
export function getTurnMark(moveCount: number, startingMark: PlayerMark = 'X'): PlayerMark {
  const secondaryMark: PlayerMark = startingMark === 'X' ? 'O' : 'X';
  return moveCount % 2 === 0 ? startingMark : secondaryMark;
}

/** Returns algebraic grid code (A1..C3) and 1-based row/column coordinates. */
export function getCellPosition(index: number): {
  code: string;
  row: number;
  column: number;
} {
  const safeIndex = index >= 0 && index < 9 ? index : 0;
  return {
    code: CELL_CODES[safeIndex] ?? 'A1',
    row: Math.floor(safeIndex / 3) + 1,
    column: (safeIndex % 3) + 1,
  };
}

/** Normalizes any candidate hex color string, falling back when invalid. */
export function normalizeHexColor(value: unknown, fallback: string): string {
  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase();
    if (HEX_COLOR_PATTERN.test(trimmed)) {
      return trimmed;
    }
  }
  return fallback;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  if (!HEX_COLOR_PATTERN.test(hex)) {
    return null;
  }
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return [r, g, b];
}

/** Converts a 6-digit hex color to an rgba() string with bounded alpha. */
export function hexToRgba(hex: string, alpha: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) {
    return `rgba(15, 118, 110, ${alpha})`;
  }
  const clampedAlpha = Math.max(0, Math.min(1, alpha));
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clampedAlpha})`;
}

/** Picks an accessible dark or light foreground hex for text placed over a player's chosen color. */
export function getContrastTextColor(hex: string): '#101815' | '#ffffff' {
  const rgb = parseHexRgb(hex);
  if (!rgb) {
    return '#ffffff';
  }
  const toLinear = (channel: number) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = rgb;
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.36 ? '#101815' : '#ffffff';
}
