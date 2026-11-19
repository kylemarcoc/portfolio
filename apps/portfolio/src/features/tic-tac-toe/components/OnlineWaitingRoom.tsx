import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  DoorOpen,
  Globe,
  Lock,
  Radio,
  RefreshCw,
  UserPen,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from '@portfolio/ui';
import type { OnlineRoomState, OnlineRoomVisibility, PlayerMark } from '../types/tic-tac-toe.types';
import { hexToRgba } from '../utils/game-engine';
import { PlayerMarkIcon } from './PlayerMarkIcon';

interface OnlineWaitingRoomProps {
  online: OnlineRoomState;
  playerName: string;
  playerColor: string;
  onLeaveRoom: () => void;
  onReconnect?: () => void;
  onChangeVisibility?: (visibility: OnlineRoomVisibility) => void;
  onOpenProfileEditor?: () => void;
}

/** Focused waiting room displayed after creating or entering a room until the opponent connects. */
export function OnlineWaitingRoom({
  online,
  playerName,
  playerColor,
  onLeaveRoom,
  onReconnect,
  onChangeVisibility,
  onOpenProfileEditor,
}: OnlineWaitingRoomProps) {
  const { t } = useTranslation();
  const [copiedTarget, setCopiedTarget] = useState<{
    kind: 'link' | 'code';
    roomCode: string;
  } | null>(null);
  const copiedLink = copiedTarget?.kind === 'link' && copiedTarget.roomCode === online.roomCode;
  const copiedCode = copiedTarget?.kind === 'code' && copiedTarget.roomCode === online.roomCode;

  useEffect(() => {
    if (!copiedTarget) {
      return;
    }
    const timer = window.setTimeout(() => setCopiedTarget(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedTarget]);

  const handleCopyInviteLink = async () => {
    if (!online.roomCode || typeof window === 'undefined') {
      return;
    }
    const inviteUrl = new URL(window.location.href);
    inviteUrl.searchParams.set('room', online.roomCode);

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(inviteUrl.toString());
        setCopiedTarget({ kind: 'link', roomCode: online.roomCode });
      }
    } catch {
      // Clipboard write may be blocked by permissions; room code badge remains visible to copy manually.
    }
  };

  const handleCopyRoomCode = async () => {
    if (!online.roomCode) {
      return;
    }
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(online.roomCode);
        setCopiedTarget({ kind: 'code', roomCode: online.roomCode });
      }
    } catch {
      // Clipboard write may be blocked by permissions; room code badge remains visible to copy manually.
    }
  };

  const isError = online.status === 'error';
  const isConnecting = online.status === 'connecting';
  const localMark: PlayerMark = online.localSeat === 'player2' ? 'O' : 'X';
  const opponentMark: PlayerMark = localMark === 'X' ? 'O' : 'X';

  const statusText = isConnecting
    ? t('ticTacToe.online.statusConnecting', { code: online.roomCode })
    : t('ticTacToe.online.statusWaitingOpponent', { code: online.roomCode });

  return (
    <Card
      variant="elevated"
      className="[--ui-surface-default:var(--ui-surface-muted)]"
      style={{ marginBlock: 0 }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ui-border pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-ui-border bg-ui-surface px-3 py-1 font-mono text-xs font-semibold tracking-wider text-ui-text">
            {t('ticTacToe.online.roomBadge', { code: online.roomCode })}
          </span>

          {!isError && online.localSeat !== 'player2' && (
            <button
              type="button"
              onClick={() =>
                onChangeVisibility?.(online.visibility === 'public' ? 'private' : 'public')
              }
              disabled={!onChangeVisibility}
              aria-pressed={online.visibility === 'public'}
              className="inline-flex items-center gap-1.5 rounded-full border border-ui-border bg-ui-surface px-2.5 py-1 text-xs font-medium text-ui-text transition hover:border-ui-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus disabled:cursor-default motion-reduce:transition-none"
            >
              {online.visibility === 'public' ? (
                <Globe
                  aria-hidden="true"
                  focusable="false"
                  className="h-3.5 w-3.5 text-ui-accent"
                />
              ) : (
                <Lock
                  aria-hidden="true"
                  focusable="false"
                  className="h-3.5 w-3.5 text-ui-text-muted"
                />
              )}
              <span>
                {online.visibility === 'public'
                  ? t('ticTacToe.online.visibilityPublic')
                  : t('ticTacToe.online.visibilityPrivate')}
              </span>
            </button>
          )}

          {!isError && (
            <span
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className="inline-flex items-center gap-2 text-xs font-medium text-ui-text-muted"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-amber-500 motion-safe:animate-pulse"
              />
              <span>{statusText}</span>
            </span>
          )}
        </div>

        <Button
          variant="secondary"
          onClick={onLeaveRoom}
          className="min-h-9! border-rose-500/35! bg-rose-500/10! px-3! py-1.5! text-xs! text-rose-700! hover:border-rose-500/55! hover:bg-rose-500/15! dark:text-rose-300!"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400"
          >
            <DoorOpen focusable="false" className="h-3.5! w-3.5!" strokeWidth={2.25} />
          </span>
          {t('ticTacToe.online.leaveRoom')}
        </Button>
      </div>

      <div className="py-6 text-center sm:py-8">
        <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center">
          {!isError && (
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-ui-accent/20 motion-safe:animate-ping"
            />
          )}
          <span
            aria-hidden="true"
            className={`relative flex h-14 w-14 items-center justify-center rounded-full border ${
              isError
                ? 'border-rose-500/40 bg-rose-500/12 text-rose-600 dark:text-rose-400'
                : 'border-ui-accent/35 bg-ui-accent/12 text-ui-accent'
            }`}
          >
            {isError ? (
              <AlertCircle focusable="false" className="h-7 w-7" />
            ) : (
              <Radio focusable="false" className="h-7 w-7" />
            )}
          </span>
        </div>

        <h2 className="font-serif text-2xl font-medium tracking-tight text-ui-text sm:text-3xl">
          {isError
            ? t('ticTacToe.online.waitingRoomErrorTitle')
            : isConnecting
              ? t('ticTacToe.online.statusConnecting', { code: online.roomCode })
              : t('ticTacToe.online.waitingRoomTitle')}
        </h2>

        {!isError && (
          <p className="mx-auto mt-2.5 max-w-md text-sm leading-6 text-ui-text-muted">
            {t('ticTacToe.online.waitingRoomDescription')}
          </p>
        )}

        {isError && online.errorCode && (
          <p
            role="alert"
            className="mx-auto mt-3 inline-flex items-center justify-center gap-2 rounded-ui-md border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm font-medium text-rose-600 dark:text-rose-400"
          >
            <AlertCircle aria-hidden="true" focusable="false" className="h-4 w-4 shrink-0" />
            <span>{t(`ticTacToe.online.errors.${online.errorCode}`)}</span>
          </p>
        )}
      </div>

      {!isError && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          <div
            className="rounded-ui-md border border-ui-border bg-ui-surface p-3.5"
            style={{ borderTopWidth: '3px', borderTopColor: playerColor }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ui-text-muted">
                <span>{t('ticTacToe.setup.youBadge')}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {t('ticTacToe.online.waitingRoomReady')}
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-ui-sm border"
                  style={{
                    backgroundColor: hexToRgba(playerColor, 0.14),
                    borderColor: hexToRgba(playerColor, 0.4),
                  }}
                >
                  <PlayerMarkIcon
                    mark={localMark}
                    color={playerColor}
                    sizeClassName="h-4 w-4"
                    strokeWidth={14}
                  />
                </span>
                <p className="truncate text-sm font-semibold text-ui-text" title={playerName}>
                  {playerName}
                </p>
              </div>
              {onOpenProfileEditor && (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={onOpenProfileEditor}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-ui-border bg-ui-surface-muted px-2.5 py-1 text-[11px] font-medium text-ui-text transition hover:border-ui-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus motion-reduce:transition-none"
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15 dark:border-white/25"
                    style={{ backgroundColor: playerColor }}
                  />
                  <UserPen aria-hidden="true" focusable="false" className="h-3 w-3" />
                  <span>{t('ticTacToe.board.editProfile')}</span>
                </button>
              )}
            </div>
          </div>

          <div className="rounded-ui-md border border-dashed border-ui-border bg-ui-surface/60 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ui-text-muted">
                {t('ticTacToe.online.opponentLabel')}
              </span>
              <span className="text-[11px] font-medium text-ui-text-muted">
                {t('ticTacToe.setup.markLabel', { mark: opponentMark })}
              </span>
            </div>
            <div className="mt-2.5 flex items-center gap-2 text-sm font-medium text-ui-text-muted">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500 motion-safe:animate-pulse"
              />
              <span>{t('ticTacToe.online.waitingRoomOpponentPending')}</span>
            </div>
          </div>
        </div>
      )}

      {isError && onReconnect && online.isConfigured && (
        <div className="border-t border-ui-border pt-4">
          <Button
            variant="primary"
            onClick={onReconnect}
            className="min-h-12! w-full px-6! py-3! text-sm! font-semibold tracking-wide shadow-md shadow-ui-accent/20 ring-1 ring-ui-action/20 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <RefreshCw aria-hidden="true" focusable="false" className="h-4.5! w-4.5!" />
            {t('ticTacToe.online.reconnect')}
          </Button>
        </div>
      )}

      {!isError && (
        <div className="flex flex-col gap-2.5 border-t border-ui-border pt-4 sm:flex-row">
          <Button
            variant="primary"
            onClick={() => void handleCopyInviteLink()}
            className="min-h-12! flex-1 px-5! py-3! text-sm! font-semibold tracking-wide shadow-md shadow-ui-accent/20 ring-1 ring-ui-action/20 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            {copiedLink ? (
              <Check aria-hidden="true" focusable="false" className="h-4.5! w-4.5!" />
            ) : (
              <Copy aria-hidden="true" focusable="false" className="h-4.5! w-4.5!" />
            )}
            {copiedLink ? t('ticTacToe.online.copiedLink') : t('ticTacToe.online.copyLink')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => void handleCopyRoomCode()}
            className="min-h-12! shrink-0 px-4! py-3! text-xs! font-semibold"
          >
            {copiedCode ? (
              <Check aria-hidden="true" focusable="false" className="h-4 w-4" />
            ) : (
              <Copy aria-hidden="true" focusable="false" className="h-4 w-4" />
            )}
            {copiedCode ? t('ticTacToe.online.copiedCode') : t('ticTacToe.online.copyCode')}
          </Button>
        </div>
      )}
    </Card>
  );
}
