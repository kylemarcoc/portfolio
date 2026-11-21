import { AlertCircle, LogIn, Radio } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from '@portfolio/ui';
import type { OnlineLobbyRoom, OnlineLobbyStatus } from '../types/tic-tac-toe.types';
import { hexToRgba } from '../utils/game-engine';
import { PlayerMarkIcon } from './PlayerMarkIcon';

export interface AvailableRoomsPanelProps {
  rooms: readonly OnlineLobbyRoom[];
  status: OnlineLobbyStatus;
  onJoinRoom: (roomCode: string) => boolean;
}

/** Live directory of open public Tic Tac Toe rooms waiting for an opponent. */
export function AvailableRoomsPanel({ rooms, status, onJoinRoom }: AvailableRoomsPanelProps) {
  const { t } = useTranslation();

  return (
    <Card
      aria-labelledby="tic-tac-toe-available-rooms-title"
      className="[--ui-surface-default:var(--ui-surface-muted)]"
      style={{ marginBlock: 0 }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Radio aria-hidden="true" focusable="false" className="h-3.5 w-3.5 text-ui-accent" />
          <h2
            id="tic-tac-toe-available-rooms-title"
            className="text-xs font-semibold uppercase tracking-[0.12em] text-ui-accent"
          >
            {t('ticTacToe.online.availableRoomsTitle')}
          </h2>
          <span className="rounded-full border border-ui-border bg-ui-surface px-2 py-0.5 text-[11px] font-medium tabular-nums text-ui-text-muted">
            {t('ticTacToe.online.availableRoomsCount', { count: rooms.length })}
          </span>
        </div>

        {status === 'connected' ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {t('ticTacToe.online.availableRoomsLive')}
          </span>
        ) : status === 'connecting' ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ui-text-muted">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-amber-500 motion-safe:animate-pulse"
            />
            {t('ticTacToe.online.availableRoomsLoading')}
          </span>
        ) : null}
      </div>

      {status === 'connecting' && rooms.length === 0 ? (
        <p className="rounded-ui-md border border-dashed border-ui-border bg-ui-surface px-4 py-5 text-center text-xs leading-5 text-ui-text-muted">
          {t('ticTacToe.online.availableRoomsLoadingDescription')}
        </p>
      ) : status === 'error' && rooms.length === 0 ? (
        <p
          role="status"
          className="flex items-start gap-2 rounded-ui-md border border-ui-border bg-ui-surface px-3.5 py-3 text-xs leading-5 text-ui-text-muted"
        >
          <AlertCircle
            aria-hidden="true"
            focusable="false"
            className="mt-0.5 h-4 w-4 shrink-0 text-ui-accent"
          />
          <span>{t('ticTacToe.online.availableRoomsError')}</span>
        </p>
      ) : rooms.length === 0 ? (
        <p className="rounded-ui-md border border-dashed border-ui-border bg-ui-surface px-4 py-5 text-center text-xs leading-5 text-ui-text-muted">
          {t('ticTacToe.online.availableRoomsEmpty')}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {rooms.map((room) => {
            const hostName = room.hostName.trim() || t('ticTacToe.defaults.player1');
            return (
              <li
                key={room.roomCode}
                className="flex flex-wrap items-center justify-between gap-3 rounded-ui-md border border-ui-border bg-ui-surface px-3.5 py-2.5"
                style={{ borderLeftWidth: '3px', borderLeftColor: room.hostColor }}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-ui-sm border"
                    style={{
                      backgroundColor: hexToRgba(room.hostColor, 0.14),
                      borderColor: hexToRgba(room.hostColor, 0.4),
                    }}
                  >
                    <PlayerMarkIcon
                      mark="X"
                      color={room.hostColor}
                      sizeClassName="h-4 w-4"
                      strokeWidth={14}
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ui-text" title={hostName}>
                      {hostName}
                    </p>
                    <p className="font-mono text-[11px] font-medium tracking-wider text-ui-text-muted">
                      {t('ticTacToe.online.roomBadge', { code: room.roomCode })}
                    </p>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  aria-label={t('ticTacToe.online.joinListedRoomAria', {
                    player: hostName,
                    code: room.roomCode,
                  })}
                  onClick={() => onJoinRoom(room.roomCode)}
                  className="min-h-9! shrink-0 px-3.5! py-1.5! text-xs! font-semibold"
                >
                  <LogIn aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                  {t('ticTacToe.online.joinListedRoom')}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
