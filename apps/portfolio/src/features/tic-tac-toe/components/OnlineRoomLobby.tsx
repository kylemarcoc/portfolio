import { useEffect, useState } from 'react';
import { AlertCircle, Check, Copy, LogIn, LogOut, Radio } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@portfolio/ui';
import type { OnlineRoomState } from '../types/tic-tac-toe.types';

interface OnlineRoomLobbyProps {
  online: OnlineRoomState;
  onCreateRoom: () => string | null;
  onJoinRoom: (roomCode: string) => boolean;
  onLeaveRoom: () => void;
}

/** Room creation, invite join prompt, shareable link copy, and connection status banner for online mode. */
export function OnlineRoomLobby({
  online,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
}: OnlineRoomLobbyProps) {
  const { t } = useTranslation();
  const [copiedRoomCode, setCopiedRoomCode] = useState<string | null>(null);
  const copiedLink = copiedRoomCode !== null && copiedRoomCode === online.roomCode;

  useEffect(() => {
    if (!copiedRoomCode) {
      return;
    }
    const timer = window.setTimeout(() => setCopiedRoomCode(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedRoomCode]);

  const handleCopyInviteLink = async () => {
    if (!online.roomCode || typeof window === 'undefined') {
      return;
    }
    const inviteUrl = new URL(window.location.href);
    inviteUrl.searchParams.set('room', online.roomCode);

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(inviteUrl.toString());
        setCopiedRoomCode(online.roomCode);
      }
    } catch {
      // Clipboard write may be blocked by permissions; room code badge remains visible to copy manually.
    }
  };

  const opponentConnected =
    online.status === 'connected' &&
    online.hostParticipant !== null &&
    online.guestParticipant !== null;

  return (
    <div
      className={
        online.roomCode === null
          ? 'mt-4 border-t border-ui-border pt-4'
          : 'mt-3 border-t border-ui-border pt-3'
      }
    >
      {!online.isConfigured ? (
        <div className="flex items-start gap-2.5 rounded-ui-md border border-ui-border bg-ui-surface p-3 text-xs leading-5 text-ui-text-muted">
          <AlertCircle
            aria-hidden="true"
            focusable="false"
            className="mt-0.5 h-4 w-4 shrink-0 text-ui-accent"
          />
          <div>
            <p className="font-semibold text-ui-text">{t('ticTacToe.online.notConfiguredTitle')}</p>
            <p className="mt-0.5">{t('ticTacToe.online.notConfiguredDescription')}</p>
          </div>
        </div>
      ) : online.roomCode === null ? (
        online.invitedRoomCode !== null ? (
          <div className="space-y-3 text-center">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center rounded-full border border-ui-border bg-ui-surface px-2.5 py-1 font-mono text-xs font-semibold tracking-wider text-ui-text">
                {t('ticTacToe.online.roomBadge', { code: online.invitedRoomCode })}
              </span>
              <p className="text-xs leading-5 text-ui-text-muted">
                {t('ticTacToe.online.joinPrompt')}
              </p>
            </div>

            <Button
              variant="primary"
              onClick={() => onJoinRoom(online.invitedRoomCode ?? '')}
              className="min-h-12! w-full px-6! py-3! text-sm! font-semibold tracking-wide shadow-md shadow-ui-accent/20 ring-1 ring-ui-action/20 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <LogIn aria-hidden="true" focusable="false" className="h-4.5! w-4.5!" />
              {t('ticTacToe.online.joinRoom')}
            </Button>

            {online.errorCode && (
              <p
                role="alert"
                className="flex items-center justify-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle
                  aria-hidden="true"
                  focusable="false"
                  className="h-3.5 w-3.5 shrink-0"
                />
                <span>{t(`ticTacToe.online.errors.${online.errorCode}`)}</span>
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3 text-center">
            <p className="text-xs leading-5 text-ui-text-muted">
              {t('ticTacToe.online.createPrompt')}
            </p>

            <Button
              variant="primary"
              onClick={() => onCreateRoom()}
              className="min-h-12! w-full px-6! py-3! text-sm! font-semibold tracking-wide shadow-md shadow-ui-accent/20 ring-1 ring-ui-action/20 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <Radio aria-hidden="true" focusable="false" className="h-4.5! w-4.5!" />
              {t('ticTacToe.online.createRoom')}
            </Button>

            {online.errorCode && (
              <p
                role="alert"
                className="flex items-center justify-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle
                  aria-hidden="true"
                  focusable="false"
                  className="h-3.5 w-3.5 shrink-0"
                />
                <span>{t(`ticTacToe.online.errors.${online.errorCode}`)}</span>
              </p>
            )}
          </div>
        )
      ) : (
        <div className="space-y-2.5 rounded-ui-md border border-ui-border bg-ui-surface p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ui-border bg-ui-surface-muted px-2.5 py-1 font-mono text-xs font-semibold tracking-wider text-ui-text">
                {t('ticTacToe.online.roomBadge', { code: online.roomCode })}
              </span>

              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ui-text-muted">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    online.status === 'error'
                      ? 'bg-rose-500'
                      : opponentConnected
                        ? 'bg-emerald-500'
                        : 'bg-amber-500 motion-safe:animate-pulse'
                  }`}
                />
                {online.status === 'connecting'
                  ? t('ticTacToe.online.statusConnecting', { code: online.roomCode })
                  : opponentConnected
                    ? t('ticTacToe.online.statusConnected')
                    : t('ticTacToe.online.statusWaitingOpponent', { code: online.roomCode })}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {online.status !== 'error' && (
                <Button
                  variant="secondary"
                  onClick={() => void handleCopyInviteLink()}
                  className="min-h-9! px-3! py-1.5! text-xs!"
                >
                  {copiedLink ? (
                    <Check
                      aria-hidden="true"
                      focusable="false"
                      className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                    />
                  ) : (
                    <Copy aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                  )}
                  {copiedLink ? t('ticTacToe.online.copiedLink') : t('ticTacToe.online.copyLink')}
                </Button>
              )}

              <Button
                variant="secondary"
                onClick={onLeaveRoom}
                className="min-h-9! px-3! py-1.5! text-xs!"
              >
                <LogOut aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                {t('ticTacToe.online.leaveRoom')}
              </Button>
            </div>
          </div>

          {online.status === 'error' && online.errorCode && (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
            >
              <AlertCircle aria-hidden="true" focusable="false" className="h-3.5 w-3.5 shrink-0" />
              <span>{t(`ticTacToe.online.errors.${online.errorCode}`)}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
