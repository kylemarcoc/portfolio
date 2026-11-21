import type { BoardState, BotDifficulty, PlayerMark } from '../types/tic-tac-toe.types';
import { getAvailableCells, getWinner } from './game-engine';

function getOpponentMark(mark: PlayerMark): PlayerMark {
  return mark === 'X' ? 'O' : 'X';
}

function findImmediateWinningMove(board: BoardState, mark: PlayerMark): number | null {
  const available = getAvailableCells(board);
  for (const index of available) {
    const nextBoard = [...board];
    nextBoard[index] = mark;
    if (getWinner(nextBoard)?.winner === mark) {
      return index;
    }
  }
  return null;
}

function pickRandomCell(cells: readonly number[], randomFn: () => number): number {
  const rawIndex = Math.floor(randomFn() * cells.length);
  const clampedIndex = Math.max(0, Math.min(cells.length - 1, rawIndex));
  return cells[clampedIndex] ?? cells[0] ?? 0;
}

function minimaxScore(
  board: string[],
  turn: PlayerMark,
  botMark: PlayerMark,
  depth: number,
  memo: Map<string, number>,
): number {
  const cacheKey = `${board.map((cell) => cell || '_').join('')}:${turn}`;
  const cached = memo.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  const winResult = getWinner(board.map((cell) => (cell === 'X' || cell === 'O' ? cell : null)));
  if (winResult !== null) {
    const score = winResult.winner === botMark ? 10 - depth : depth - 10;
    memo.set(cacheKey, score);
    return score;
  }

  const available: number[] = [];
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] === '') {
      available.push(index);
    }
  }

  if (available.length === 0) {
    memo.set(cacheKey, 0);
    return 0;
  }

  const isMaximizing = turn === botMark;
  const nextTurn = getOpponentMark(turn);
  let bestScore = isMaximizing ? -Infinity : Infinity;

  for (const index of available) {
    board[index] = turn;
    const score = minimaxScore(board, nextTurn, botMark, depth + 1, memo);
    board[index] = '';

    if (isMaximizing) {
      if (score > bestScore) bestScore = score;
    } else if (score < bestScore) {
      bestScore = score;
    }
  }

  memo.set(cacheKey, bestScore);
  return bestScore;
}

function chooseHardMove(
  board: BoardState,
  botMark: PlayerMark,
  randomFn: () => number,
): number | null {
  const available = getAvailableCells(board);
  if (available.length === 0) {
    return null;
  }

  // Opening move shortcut: center and corners are optimal first moves on an empty board.
  if (available.length === 9) {
    return pickRandomCell([0, 2, 4, 6, 8], randomFn);
  }

  const mutableBoard = board.map((cell) => cell ?? '');
  const opponentMark = getOpponentMark(botMark);
  const memo = new Map<string, number>();

  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const index of available) {
    mutableBoard[index] = botMark;
    const score = minimaxScore(mutableBoard, opponentMark, botMark, 1, memo);
    mutableBoard[index] = '';

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [index];
    } else if (score === bestScore) {
      bestMoves.push(index);
    }
  }

  return pickRandomCell(bestMoves, randomFn);
}

/**
 * Selects the bot's next cell index according to difficulty:
 * - easy: picks a random open tile
 * - medium: takes an immediate win or blocks an immediate opponent win, otherwise random
 * - hard: memoized Minimax optimal play (never loses)
 */
export function chooseBotMove(
  board: BoardState,
  botMark: PlayerMark,
  difficulty: BotDifficulty,
  randomFn: () => number = Math.random,
): number | null {
  const available = getAvailableCells(board);
  if (available.length === 0 || getWinner(board) !== null) {
    return null;
  }

  if (difficulty === 'easy') {
    return pickRandomCell(available, randomFn);
  }

  if (difficulty === 'medium') {
    const winningMove = findImmediateWinningMove(board, botMark);
    if (winningMove !== null) {
      return winningMove;
    }

    const blockMove = findImmediateWinningMove(board, getOpponentMark(botMark));
    if (blockMove !== null) {
      return blockMove;
    }

    return pickRandomCell(available, randomFn);
  }

  return chooseHardMove(board, botMark, randomFn);
}
