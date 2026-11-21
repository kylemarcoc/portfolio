import type { CSSProperties } from 'react';
import type { PlayerMark } from '../types/tic-tac-toe.types';
import styles from './TicTacToeEffects.module.css';

interface PlayerMarkIconProps {
  mark: PlayerMark;
  color: string;
  sizeClassName?: string;
  animated?: boolean;
  ghost?: boolean;
  strokeWidth?: number;
}

/** Crisp SVG X/O mark with optional stroke-draw entrance or translucent hover preview. */
export function PlayerMarkIcon({
  mark,
  color,
  sizeClassName = 'h-10 w-10 sm:h-12 sm:w-12',
  animated = false,
  ghost = false,
  strokeWidth = 11,
}: PlayerMarkIconProps) {
  const style: CSSProperties = { color };

  if (mark === 'X') {
    return (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        focusable="false"
        style={style}
        className={`${sizeClassName} ${animated ? styles.markEnter : ''} ${ghost ? styles.ghostMark : ''}`.trim()}
      >
        <line
          x1="22"
          y1="22"
          x2="78"
          y2="78"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className={animated ? styles.strokeX1 : undefined}
        />
        <line
          x1="78"
          y1="22"
          x2="22"
          y2="78"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className={animated ? styles.strokeX2 : undefined}
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={style}
      className={`${sizeClassName} ${animated ? styles.markEnter : ''} ${ghost ? styles.ghostMark : ''}`.trim()}
    >
      <circle
        cx="50"
        cy="50"
        r="28"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        className={animated ? styles.strokeO : undefined}
      />
    </svg>
  );
}
