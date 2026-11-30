import { useEffect, type Dispatch, type RefObject } from 'react';
import { BOT_MOVE_DELAY_MS } from '../constants/game-config';
import type { BoardState, BotDifficulty } from '../types/tic-tac-toe.types';
import { chooseBotMove } from '../utils/bot-ai';
import { evaluateBoard, getTurnMark } from '../utils/game-engine';
import { playBoardMoveSound } from '../utils/sound-effects';
import {
  createMatchId,
  type GameAction,
  type InternalGameState,
  type PlayerDisplayDefaults,
} from './gameReducer';

interface UseBotMoveEffectParams {
  isBotTurn: boolean;
  board: BoardState;
  difficulty: BotDifficulty;
  moveNonce: number;
  latestRef: RefObject<{
    state: InternalGameState;
    resolvedDefaults: PlayerDisplayDefaults;
  }>;
  dispatch: Dispatch<GameAction>;
}

/** Schedules the local AI bot's delayed move when it is O's turn in single-player mode. */
export function useBotMoveEffect({
  isBotTurn,
  board,
  difficulty,
  moveNonce,
  latestRef,
  dispatch,
}: UseBotMoveEffectParams): void {
  useEffect(() => {
    if (!isBotTurn) {
      return;
    }

    const timerId = window.setTimeout(() => {
      const current = latestRef.current;
      if (
        current.state.mode !== 'single' ||
        evaluateBoard(current.state.board).status !== 'playing' ||
        getTurnMark(current.state.moveLog.length) !== 'O'
      ) {
        return;
      }

      const moveIndex = chooseBotMove(current.state.board, 'O', current.state.difficulty);
      if (moveIndex === null) {
        return;
      }

      if (current.state.soundEnabled) {
        playBoardMoveSound(current.state.board, moveIndex, 'O');
      }

      dispatch({
        type: 'APPLY_MOVE',
        index: moveIndex,
        defaults: current.resolvedDefaults,
        playedAt: new Date().toISOString(),
        matchId: createMatchId(current.state.moveNonce + 1),
      });
    }, BOT_MOVE_DELAY_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [isBotTurn, board, difficulty, moveNonce, latestRef, dispatch]);
}
