import { useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { RotateCcw, Sparkles, Trophy, Undo2, UserPen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from '@portfolio/ui';
import { WIN_LINE_COORDINATES } from '../constants/game-config';
import type {
  BoardState,
  GameMode,
  GameStatus,
  MoveRecord,
  OnlineRoomState,
  PlayerMark,
  PlayerRole,
  WinResult,
} from '../types/tic-tac-toe.types';
import { getCellPosition, hexToRgba } from '../utils/game-engine';
import { PlayerMarkIcon } from './PlayerMarkIcon';
import styles from './TicTacToeEffects.module.css';

interface GameBoardProps {
  mode: GameMode;
  board: BoardState;
  moveLog: readonly MoveRecord[];
  lastMove: { index: number; nonce: number } | null;
  roundResetNonce?: number;
  status: GameStatus;
  winResult: WinResult | null;
  currentTurn: PlayerMark;
  isBotTurn: boolean;
  canUndo: boolean;
  canStartNewRound: boolean;
  online: OnlineRoomState;
  player1Name: string;
  player1Color: string;
  player2Name: string;
  player2Color: string;
  highlightedCellIndex: number | null;
  onSelectTile: (index: number) => void;
  onUndoMove: () => void;
  onNewRound: () => void;
  onOpenProfileEditor?: () => void;
}

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;

/** Interactive 3x3 board with tile click effects, win line animation, and keyboard grid navigation. */
export function GameBoard({
  mode,
  board,
  moveLog,
  lastMove,
  roundResetNonce = 0,
  status,
  winResult,
  currentTurn,
  isBotTurn,
  canUndo,
  canStartNewRound,
  online,
  player1Name,
  player1Color,
  player2Name,
  player2Color,
  highlightedCellIndex,
  onSelectTile,
  onUndoMove,
  onNewRound,
  onOpenProfileEditor,
}: GameBoardProps) {
  const { t } = useTranslation();
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const moveByCell = new Map<number, MoveRecord>();
  for (const move of moveLog) {
    moveByCell.set(move.cellIndex, move);
  }

  const activePlayerName = currentTurn === 'X' ? player1Name : player2Name;
  const activePlayerColor = currentTurn === 'X' ? player1Color : player2Color;

  const winnerName =
    winResult?.winner === 'X' ? player1Name : winResult?.winner === 'O' ? player2Name : null;
  const winnerColor =
    winResult?.winner === 'X' ? player1Color : winResult?.winner === 'O' ? player2Color : null;
  const winLineKey = winResult ? winResult.line.join(',') : null;
  const winLineCoords = winLineKey ? WIN_LINE_COORDINATES[winLineKey] : undefined;

  const handleTileKeyDown = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    let targetIndex: number | null = null;
    if (event.key === 'ArrowRight') targetIndex = (index + 1) % 9;
    else if (event.key === 'ArrowLeft') targetIndex = (index + 8) % 9;
    else if (event.key === 'ArrowDown') targetIndex = (index + 3) % 9;
    else if (event.key === 'ArrowUp') targetIndex = (index + 6) % 9;
    else if (event.key === 'Home') targetIndex = 0;
    else if (event.key === 'End') targetIndex = 8;

    if (targetIndex !== null) {
      event.preventDefault();
      tileRefs.current[targetIndex]?.focus();
    }
  };

  const hasOnlineOpponent =
    online.status === 'connected' &&
    online.hostParticipant !== null &&
    online.guestParticipant !== null;
  const expectedOnlineSeat: PlayerRole = currentTurn === 'X' ? 'player1' : 'player2';
  const isBoardLockedByOnline =
    mode === 'online' && (!hasOnlineOpponent || online.localSeat !== expectedOnlineSeat);

  let statusText = t('ticTacToe.status.turn', {
    player: activePlayerName,
    mark: currentTurn,
  });
  if (mode === 'online') {
    if (!online.isConfigured) {
      statusText = t('ticTacToe.online.notConfiguredShort');
    } else if (online.status === 'error' && online.errorCode) {
      statusText = t(`ticTacToe.online.errors.${online.errorCode}`);
    } else if (online.roomCode === null || online.status === 'idle') {
      statusText = t('ticTacToe.online.statusIdle');
    } else if (online.status === 'connecting') {
      statusText = t('ticTacToe.online.statusConnecting', { code: online.roomCode });
    } else if (!hasOnlineOpponent) {
      statusText = t('ticTacToe.online.statusWaitingOpponent', { code: online.roomCode });
    } else if (status === 'won' && winnerName && winResult) {
      statusText = t('ticTacToe.status.won', {
        player: winnerName,
        mark: winResult.winner,
      });
    } else if (status === 'draw') {
      statusText = t('ticTacToe.status.draw');
    } else if (online.localSeat === expectedOnlineSeat) {
      statusText = t('ticTacToe.online.yourTurn', {
        player: activePlayerName,
        mark: currentTurn,
      });
    } else {
      statusText = t('ticTacToe.online.opponentTurn', {
        player: activePlayerName,
        mark: currentTurn,
      });
    }
  } else if (isBotTurn) {
    statusText = t('ticTacToe.status.botThinking', { player: player2Name });
  } else if (status === 'won' && winnerName && winResult) {
    statusText = t('ticTacToe.status.won', {
      player: winnerName,
      mark: winResult.winner,
    });
  } else if (status === 'draw') {
    statusText = t('ticTacToe.status.draw');
  }

  const bannerColor = winnerColor ?? (status === 'playing' ? activePlayerColor : undefined);

  const localPlayer =
    mode === 'online' && hasOnlineOpponent && online.localSeat !== null
      ? online.localSeat === 'player2'
        ? {
            name: player2Name,
            color: player2Color,
            mark: 'O' as PlayerMark,
            isActiveTurn: status === 'playing' && currentTurn === 'O',
          }
        : {
            name: player1Name,
            color: player1Color,
            mark: 'X' as PlayerMark,
            isActiveTurn: status === 'playing' && currentTurn === 'X',
          }
      : null;

  const isRoundResetting = roundResetNonce > 0 && moveLog.length === 0;
  const resetPopClass = isRoundResetting
    ? roundResetNonce % 2 === 1
      ? styles.tileResetPopA
      : styles.tileResetPopB
    : '';

  return (
    <Card className="[--ui-surface-default:var(--ui-surface-muted)]" style={{ marginBlock: 0 }}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="flex items-center gap-2.5 rounded-full border border-ui-border bg-ui-surface px-3.5 py-2 text-sm font-semibold text-ui-text"
          style={
            bannerColor
              ? {
                  borderColor: hexToRgba(bannerColor, 0.45),
                  backgroundColor: hexToRgba(bannerColor, 0.1),
                }
              : undefined
          }
        >
          {status === 'won' && winnerColor ? (
            <Trophy
              aria-hidden="true"
              focusable="false"
              className="h-4 w-4 shrink-0"
              style={{ color: winnerColor }}
            />
          ) : (
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor: bannerColor ?? 'var(--ui-text-muted)',
              }}
            />
          )}
          <span>{statusText}</span>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ui-text-muted">
          <Sparkles aria-hidden="true" focusable="false" className="h-3.5 w-3.5 text-ui-accent" />
          {t('ticTacToe.board.moveCount', { count: moveLog.length })}
        </span>
      </div>

      <div className="mx-auto max-w-[23rem] sm:max-w-[25rem]">
        <div
          role="grid"
          aria-label={t('ticTacToe.board.gridLabel')}
          className="relative grid grid-cols-3 gap-2.5 sm:gap-3"
        >
          {board.map((cell, index) => {
            const { code, row, column } = getCellPosition(index);
            const cellMove = moveByCell.get(index);
            const markColor =
              cell === 'X' ? player1Color : cell === 'O' ? player2Color : activePlayerColor;
            const ownerName =
              cell === 'X' ? player1Name : cell === 'O' ? player2Name : activePlayerName;

            const isWinningCell = winResult?.line.includes(index) ?? false;
            const isDimmedByWin = status === 'won' && !isWinningCell;
            const isLatestMove = lastMove?.index === index && cell !== null;
            const isHighlightedFromHistory = highlightedCellIndex === index;
            const isInteractive =
              cell === null && status === 'playing' && !isBotTurn && !isBoardLockedByOnline;
            const resetWaveStep = Math.floor(index / 3) + (index % 3);

            const tileStyle = {
              '--tile-color': markColor,
              '--tile-tint': hexToRgba(markColor, 0.16),
              '--tile-glow': hexToRgba(markColor, 0.38),
              ...(isRoundResetting ? { '--reset-delay': `${resetWaveStep * 45}ms` } : {}),
              borderColor:
                isWinningCell || isHighlightedFromHistory
                  ? markColor
                  : cell !== null
                    ? hexToRgba(markColor, 0.42)
                    : undefined,
              backgroundColor: isWinningCell
                ? hexToRgba(markColor, 0.16)
                : isHighlightedFromHistory
                  ? hexToRgba(markColor, 0.12)
                  : cell !== null
                    ? hexToRgba(markColor, 0.06)
                    : undefined,
            } as CSSProperties;

            const ariaLabel =
              cell !== null
                ? t('ticTacToe.board.occupiedCellAria', {
                    row,
                    column,
                    code,
                    mark: cell,
                    player: ownerName,
                  })
                : t('ticTacToe.board.emptyCellAria', { row, column, code });

            return (
              <button
                key={index}
                ref={(node) => {
                  tileRefs.current[index] = node;
                }}
                type="button"
                aria-label={ariaLabel}
                aria-disabled={!isInteractive}
                data-cell-code={code}
                data-effect-nonce={isLatestMove && lastMove ? String(lastMove.nonce) : undefined}
                data-reset-nonce={isRoundResetting ? String(roundResetNonce) : undefined}
                data-winning-cell={isWinningCell ? 'true' : undefined}
                style={tileStyle}
                onKeyDown={(event) => handleTileKeyDown(index, event)}
                onClick={() => {
                  if (isInteractive) {
                    onSelectTile(index);
                  }
                }}
                className={`${styles.tileButton} ${isInteractive ? styles.tileInteractive : ''} ${
                  isWinningCell ? styles.winningTile : ''
                } ${resetPopClass} ${
                  isDimmedByWin ? 'opacity-55' : ''
                } group relative flex aspect-square items-center justify-center rounded-ui-lg border-2 border-ui-border bg-ui-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2 top-1.5 text-[10px] font-semibold tracking-wider text-ui-text-muted/65"
                >
                  {code}
                </span>

                {isRoundResetting && (
                  <span
                    key={`reset-${roundResetNonce}`}
                    aria-hidden="true"
                    data-reset-effect="true"
                    className="pointer-events-none absolute inset-0"
                  >
                    <span className={styles.tileResetWash} />
                    <span className={styles.tileResetRing} />
                    <span className={styles.tileResetSheen} />
                  </span>
                )}

                {isLatestMove && lastMove && (
                  <span
                    key={`effect-${lastMove.nonce}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                  >
                    <span className={styles.tileFlash} />
                    <span className={styles.tileRipple} />
                    {SPARK_ANGLES.map((angle) => (
                      <span
                        key={angle}
                        className={styles.tileSpark}
                        style={{ '--spark-angle': `${angle}deg` } as CSSProperties}
                      />
                    ))}
                  </span>
                )}

                {cell !== null && cellMove ? (
                  <PlayerMarkIcon
                    key={`mark-${cellMove.id}`}
                    mark={cell}
                    color={markColor}
                    animated
                    sizeClassName="h-11 w-11 sm:h-14 sm:w-14"
                  />
                ) : cell !== null ? (
                  <PlayerMarkIcon
                    mark={cell}
                    color={markColor}
                    sizeClassName="h-11 w-11 sm:h-14 sm:w-14"
                  />
                ) : isInteractive ? (
                  <PlayerMarkIcon
                    mark={currentTurn}
                    color={activePlayerColor}
                    ghost
                    sizeClassName="h-10 w-10 sm:h-12 sm:w-12"
                  />
                ) : null}
              </button>
            );
          })}

          {winLineCoords && winnerColor && (
            <svg
              viewBox="0 0 300 300"
              aria-hidden="true"
              focusable="false"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <line
                x1={winLineCoords.x1}
                y1={winLineCoords.y1}
                x2={winLineCoords.x2}
                y2={winLineCoords.y2}
                stroke={winnerColor}
                strokeWidth="10"
                strokeLinecap="round"
                className={styles.winStrikeLine}
              />
            </svg>
          )}
        </div>
      </div>

      <div
        className={
          localPlayer
            ? 'mt-6 grid grid-cols-1 items-center gap-3 border-t border-ui-border pt-4 sm:grid-cols-[1fr_minmax(0,auto)_1fr]'
            : 'mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-ui-border pt-4'
        }
      >
        {localPlayer ? (
          onOpenProfileEditor ? (
            <div className="justify-self-center sm:justify-self-start">
              <Button
                variant="secondary"
                aria-haspopup="dialog"
                onClick={onOpenProfileEditor}
                className="min-h-10! px-3.5! py-2! text-xs!"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-black/15 dark:border-white/25"
                  style={{ backgroundColor: localPlayer.color }}
                />
                <UserPen aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                {t('ticTacToe.board.editProfile')}
              </Button>
            </div>
          ) : (
            <div aria-hidden="true" className="hidden sm:block" />
          )
        ) : (
          <div>
            <Button
              variant="secondary"
              disabled={!canUndo}
              onClick={onUndoMove}
              className="min-h-10! px-4! py-2! text-xs!"
            >
              <Undo2 aria-hidden="true" focusable="false" className="h-4 w-4" />
              {t('ticTacToe.board.undo')}
            </Button>
          </div>
        )}

        {localPlayer && (
          <div
            data-local-player="true"
            className="inline-flex min-w-0 max-w-full items-center gap-2 justify-self-center rounded-full border border-ui-border bg-ui-surface px-3 py-1.5 transition-colors motion-reduce:transition-none"
            style={{
              borderColor: localPlayer.isActiveTurn
                ? hexToRgba(localPlayer.color, 0.55)
                : hexToRgba(localPlayer.color, 0.3),
              backgroundColor: localPlayer.isActiveTurn
                ? hexToRgba(localPlayer.color, 0.1)
                : undefined,
            }}
          >
            <span
              aria-hidden="true"
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
              style={{
                backgroundColor: hexToRgba(localPlayer.color, 0.14),
                borderColor: hexToRgba(localPlayer.color, 0.4),
              }}
            >
              <PlayerMarkIcon
                mark={localPlayer.mark}
                color={localPlayer.color}
                sizeClassName="h-3 w-3"
                strokeWidth={15}
              />
            </span>
            <span className="sr-only">{t('ticTacToe.setup.youBadge')}: </span>
            <span
              className="max-w-[10rem] truncate text-sm font-semibold text-ui-text"
              title={localPlayer.name}
            >
              {localPlayer.name}
            </span>
          </div>
        )}

        <div className={localPlayer ? 'justify-self-center sm:justify-self-end' : undefined}>
          <Button
            variant={status === 'playing' ? 'secondary' : 'primary'}
            disabled={!canStartNewRound}
            onClick={onNewRound}
            className="min-h-10! px-4! py-2! text-xs!"
          >
            <RotateCcw aria-hidden="true" focusable="false" className="h-4 w-4" />
            {status === 'playing'
              ? t('ticTacToe.board.restartRound')
              : t('ticTacToe.board.playAgain')}
          </Button>
        </div>
      </div>
    </Card>
  );
}
