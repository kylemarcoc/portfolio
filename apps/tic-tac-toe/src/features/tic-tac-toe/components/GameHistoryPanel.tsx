import { History, Info, RotateCcw, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from '@portfolio/ui';
import type { GameMode, GameStatus, MatchRecord, MoveRecord } from '../types/tic-tac-toe.types';
import { getContrastTextColor, hexToRgba } from '../utils/game-engine';

interface GameHistoryPanelProps {
  mode: GameMode;
  status: GameStatus;
  player1Name: string;
  player1Color: string;
  player2Name: string;
  player2Color: string;
  moveLog: readonly MoveRecord[];
  matchHistory: readonly MatchRecord[];
  scoreboard: {
    player1Wins: number;
    player2Wins: number;
    draws: number;
    totalMatches: number;
  };
  onRewindToMove: (moveNumber: number) => void;
  onHighlightCell: (index: number | null) => void;
  onClearMatchHistory: () => void;
}

/** Right-panel scoreboard, current game move table, and completed match history table. */
export function GameHistoryPanel({
  mode,
  status,
  player1Name,
  player1Color,
  player2Name,
  player2Color,
  moveLog,
  matchHistory,
  scoreboard,
  onRewindToMove,
  onHighlightCell,
  onClearMatchHistory,
}: GameHistoryPanelProps) {
  const { t } = useTranslation();

  return (
    <aside aria-label={t('ticTacToe.history.panelAria')} className="space-y-4">
      {mode === 'online' && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-ui-md border border-ui-accent/35 bg-ui-accent/10 px-3.5 py-2.5 text-xs leading-5 text-ui-text"
        >
          <Info
            aria-hidden="true"
            focusable="false"
            className="mt-0.5 h-4 w-4 shrink-0 text-ui-accent"
          />
          <p>
            <span className="font-semibold">{t('ticTacToe.history.roomOnlyTitle')}</span>{' '}
            <span className="text-ui-text-muted">{t('ticTacToe.history.roomOnlyDescription')}</span>
          </p>
        </div>
      )}

      <Card className="[--ui-surface-default:var(--ui-surface-muted)]" style={{ marginBlock: 0 }}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-ui-accent">
              {t('ticTacToe.scoreboard.title')}
            </h2>
            {mode === 'online' && (
              <span className="rounded-full border border-ui-accent/30 bg-ui-accent/10 px-2 py-0.5 text-[10px] font-semibold text-ui-accent">
                {t('ticTacToe.history.roomOnlyBadge')}
              </span>
            )}
          </div>
          <span className="text-xs font-medium text-ui-text-muted">
            {t('ticTacToe.scoreboard.totalMatches', { count: scoreboard.totalMatches })}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div
            className="rounded-ui-md border border-ui-border bg-ui-surface p-2.5 text-center"
            style={{ borderBottomWidth: '3px', borderBottomColor: player1Color }}
          >
            <p className="truncate text-xs font-medium text-ui-text-muted" title={player1Name}>
              {player1Name}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-ui-text">
              {scoreboard.player1Wins}
            </p>
          </div>

          <div className="rounded-ui-md border border-ui-border bg-ui-surface p-2.5 text-center">
            <p className="truncate text-xs font-medium text-ui-text-muted">
              {t('ticTacToe.scoreboard.draws')}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-ui-text">
              {scoreboard.draws}
            </p>
          </div>

          <div
            className="rounded-ui-md border border-ui-border bg-ui-surface p-2.5 text-center"
            style={{ borderBottomWidth: '3px', borderBottomColor: player2Color }}
          >
            <p className="truncate text-xs font-medium text-ui-text-muted" title={player2Name}>
              {player2Name}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-ui-text">
              {scoreboard.player2Wins}
            </p>
          </div>
        </div>
      </Card>

      <Card className="[--ui-surface-default:var(--ui-surface-muted)]" style={{ marginBlock: 0 }}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ui-text">
            {t('ticTacToe.history.moveLogTitle')}
          </h2>
          <span className="rounded-full border border-ui-border bg-ui-surface px-2.5 py-0.5 text-xs font-medium text-ui-text-muted">
            {moveLog.length}/9
          </span>
        </div>

        {moveLog.length === 0 ? (
          <p className="rounded-ui-md border border-dashed border-ui-border bg-ui-surface px-4 py-6 text-center text-xs leading-5 text-ui-text-muted">
            {t('ticTacToe.history.moveLogEmpty')}
          </p>
        ) : (
          <div className="max-h-64 overflow-auto rounded-ui-md border border-ui-border bg-ui-surface">
            <table className="w-full border-collapse text-left text-xs">
              <caption className="sr-only">{t('ticTacToe.history.moveLogCaption')}</caption>
              <thead className="sticky top-0 bg-ui-surface-muted text-[11px] font-semibold uppercase tracking-wider text-ui-text-muted">
                <tr>
                  <th scope="col" className="border-b border-ui-border px-3 py-2">
                    {t('ticTacToe.history.columns.turn')}
                  </th>
                  <th scope="col" className="border-b border-ui-border px-3 py-2">
                    {t('ticTacToe.history.columns.player')}
                  </th>
                  <th scope="col" className="border-b border-ui-border px-3 py-2">
                    {t('ticTacToe.history.columns.tile')}
                  </th>
                  <th scope="col" className="border-b border-ui-border px-3 py-2 text-right">
                    {t('ticTacToe.history.columns.action')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ui-border">
                {moveLog.map((move) => {
                  const liveName = move.playerRole === 'player1' ? player1Name : player2Name;
                  const liveColor = move.playerRole === 'player1' ? player1Color : player2Color;
                  const isLatest = move.moveNumber === moveLog.length;
                  const canRewindHere =
                    status === 'playing' &&
                    !isLatest &&
                    mode !== 'online' &&
                    (mode === 'multiplayer' || move.moveNumber % 2 === 0);

                  return (
                    <tr
                      key={move.id}
                      onMouseEnter={() => onHighlightCell(move.cellIndex)}
                      onMouseLeave={() => onHighlightCell(null)}
                      className={
                        isLatest ? 'bg-ui-surface-muted/70' : 'hover:bg-ui-surface-muted/40'
                      }
                    >
                      <td className="px-3 py-2 font-mono font-medium text-ui-text-muted">
                        #{move.moveNumber}
                      </td>
                      <td className="px-3 py-2">
                        <span className="inline-flex max-w-[9rem] items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                            style={{
                              backgroundColor: liveColor,
                              color: getContrastTextColor(liveColor),
                            }}
                          >
                            {move.mark}
                          </span>
                          <span className="truncate font-medium text-ui-text" title={liveName}>
                            {liveName}
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono font-semibold text-ui-text">
                        {move.cellCode}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {canRewindHere ? (
                          <button
                            type="button"
                            onClick={() => onRewindToMove(move.moveNumber)}
                            className="inline-flex items-center gap-1 rounded-ui-sm border border-ui-border px-2 py-0.5 text-[11px] font-medium text-ui-text hover:border-ui-accent hover:text-ui-accent"
                          >
                            <RotateCcw aria-hidden="true" focusable="false" className="h-3 w-3" />
                            {t('ticTacToe.history.rewind')}
                          </button>
                        ) : (
                          <span className="text-[11px] text-ui-text-muted">
                            {isLatest ? t('ticTacToe.history.latestMove') : '—'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="[--ui-surface-default:var(--ui-surface-muted)]" style={{ marginBlock: 0 }}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <History aria-hidden="true" focusable="false" className="h-4 w-4 text-ui-accent" />
            <h2 className="text-sm font-semibold text-ui-text">
              {t('ticTacToe.history.matchHistoryTitle')}
            </h2>
            {mode === 'online' && (
              <span className="rounded-full border border-ui-accent/30 bg-ui-accent/10 px-2 py-0.5 text-[10px] font-semibold text-ui-accent">
                {t('ticTacToe.history.roomOnlyBadge')}
              </span>
            )}
          </div>

          {matchHistory.length > 0 && (
            <Button
              variant="secondary"
              onClick={onClearMatchHistory}
              className="min-h-8! px-2.5! py-1! text-xs!"
            >
              <Trash2 aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
              {t('ticTacToe.history.clearHistory')}
            </Button>
          )}
        </div>

        {matchHistory.length === 0 ? (
          <p className="rounded-ui-md border border-dashed border-ui-border bg-ui-surface px-4 py-6 text-center text-xs leading-5 text-ui-text-muted">
            {mode === 'online'
              ? t('ticTacToe.history.matchHistoryEmpty')
              : t('ticTacToe.history.matchHistoryEmptyLocal')}
          </p>
        ) : (
          <div className="max-h-72 overflow-auto rounded-ui-md border border-ui-border bg-ui-surface">
            <table className="w-full border-collapse text-left text-xs">
              <caption className="sr-only">{t('ticTacToe.history.matchHistoryCaption')}</caption>
              <thead className="sticky top-0 bg-ui-surface-muted text-[11px] font-semibold uppercase tracking-wider text-ui-text-muted">
                <tr>
                  <th scope="col" className="border-b border-ui-border px-3 py-2">
                    {t('ticTacToe.history.columns.game')}
                  </th>
                  <th scope="col" className="border-b border-ui-border px-3 py-2">
                    {t('ticTacToe.history.columns.mode')}
                  </th>
                  <th scope="col" className="border-b border-ui-border px-3 py-2">
                    {t('ticTacToe.history.columns.result')}
                  </th>
                  <th scope="col" className="border-b border-ui-border px-3 py-2 text-right">
                    {t('ticTacToe.history.columns.moves')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ui-border">
                {matchHistory.map((match) => {
                  const winnerColor =
                    match.winnerRole === 'player1'
                      ? match.player1Color
                      : match.winnerRole === 'player2'
                        ? match.player2Color
                        : null;

                  const modeLabel =
                    match.mode === 'single' && match.difficulty
                      ? t('ticTacToe.history.modeBot', {
                          difficulty: t(`ticTacToe.difficulty.${match.difficulty}`),
                        })
                      : match.mode === 'online'
                        ? t('ticTacToe.modes.online')
                        : t('ticTacToe.modes.multiplayer');

                  return (
                    <tr key={match.id} className="hover:bg-ui-surface-muted/40">
                      <td className="px-3 py-2.5 align-top font-mono font-medium text-ui-text-muted">
                        #{match.gameNumber}
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <p className="font-medium text-ui-text">{modeLabel}</p>
                        <p className="mt-0.5 text-[11px] text-ui-text-muted">
                          <span style={{ color: match.player1Color }} className="font-semibold">
                            {match.player1Name}
                          </span>{' '}
                          {t('ticTacToe.history.versus')}{' '}
                          <span style={{ color: match.player2Color }} className="font-semibold">
                            {match.player2Name}
                          </span>
                        </p>
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        {match.winnerRole === 'draw' || !match.winnerName || !winnerColor ? (
                          <span className="inline-flex rounded-full border border-ui-border bg-ui-surface-muted px-2 py-0.5 text-[11px] font-semibold text-ui-text-muted">
                            {t('ticTacToe.history.drawBadge')}
                          </span>
                        ) : (
                          <span
                            className="inline-flex max-w-[8.5rem] items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                            style={{
                              borderColor: hexToRgba(winnerColor, 0.45),
                              backgroundColor: hexToRgba(winnerColor, 0.14),
                              color: 'var(--ui-text-default)',
                            }}
                          >
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: winnerColor }}
                            />
                            <span className="truncate" title={match.winnerName}>
                              {match.winnerName}
                            </span>
                            <span className="shrink-0 text-[10px] opacity-80">
                              ({match.winnerMark})
                            </span>
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right align-top font-mono font-medium text-ui-text">
                        {match.totalMoves}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </aside>
  );
}
