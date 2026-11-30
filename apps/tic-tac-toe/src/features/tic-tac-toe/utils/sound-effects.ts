import type { BoardState, PlayerMark } from '../types/tic-tac-toe.types';
import { evaluateBoard } from './game-engine';

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const AudioCtx = window.AudioContext;
  if (typeof AudioCtx !== 'function') {
    return null;
  }
  if (sharedAudioContext === null) {
    try {
      sharedAudioContext = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedAudioContext.state === 'suspended') {
    void sharedAudioContext.resume().catch(() => {});
  }
  return sharedAudioContext;
}

function playTone(
  context: AudioContext,
  frequency: number,
  startOffsetSeconds: number,
  durationSeconds: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
) {
  const now = context.currentTime + startOffsetSeconds;
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);

  oscillator.connect(gain);
  gain.connect(context.destination);

  oscillator.start(now);
  oscillator.stop(now + durationSeconds + 0.02);
}

/** Plays a subtle synthesized chime when a tile is placed or a game ends. */
export function playGameEffectSound(event: 'move-x' | 'move-o' | 'win' | 'draw'): void {
  const context = getAudioContext();
  if (!context) {
    return;
  }

  try {
    if (event === 'move-x') {
      playTone(context, 523.25, 0, 0.11, 0.06, 'triangle');
      return;
    }
    if (event === 'move-o') {
      playTone(context, 392.0, 0, 0.12, 0.06, 'sine');
      return;
    }
    if (event === 'win') {
      playTone(context, 523.25, 0, 0.14, 0.07, 'triangle');
      playTone(context, 659.25, 0.09, 0.14, 0.07, 'triangle');
      playTone(context, 783.99, 0.18, 0.24, 0.08, 'triangle');
      return;
    }
    playTone(context, 349.23, 0, 0.15, 0.05, 'sine');
    playTone(context, 329.63, 0.12, 0.2, 0.05, 'sine');
  } catch {
    // Audio playback is an enhancement; ignore browser policy restrictions.
  }
}

export function getMoveSoundEvent(mark: PlayerMark): 'move-x' | 'move-o' {
  return mark === 'X' ? 'move-x' : 'move-o';
}

/** Plays the outcome or move chime resulting from placing `mark` at `index`. */
export function playBoardMoveSound(board: BoardState, index: number, mark: PlayerMark): void {
  const nextBoard = [...board];
  nextBoard[index] = mark;
  const nextEval = evaluateBoard(nextBoard);
  if (nextEval.status === 'won') playGameEffectSound('win');
  else if (nextEval.status === 'draw') playGameEffectSound('draw');
  else playGameEffectSound(getMoveSoundEvent(mark));
}
