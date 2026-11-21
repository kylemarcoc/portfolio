import { useState } from 'react';
import { AlertCircle, Globe, Lock, LogIn, Radio } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@portfolio/ui';
import type { OnlineRoomState, OnlineRoomVisibility } from '../types/tic-tac-toe.types';
import { JoinRoomDialog } from './JoinRoomDialog';

interface OnlineRoomLobbyProps {
  online: OnlineRoomState;
  onCreateRoom: (visibility?: OnlineRoomVisibility) => string | null;
  onJoinRoom: (roomCode: string) => boolean;
  onChangeVisibility: (visibility: OnlineRoomVisibility) => void;
  onClearError?: () => void;
}

/** Pre-room action area for creating a public/private room or opening the join-room dialog. */
export function OnlineRoomLobby({
  online,
  onCreateRoom,
  onJoinRoom,
  onChangeVisibility,
  onClearError,
}: OnlineRoomLobbyProps) {
  const { t } = useTranslation();
  const [isJoinDialogOpen, setIsJoinDialogOpen] = useState(false);

  const handleOpenJoinDialog = () => {
    if (online.errorCode !== null) {
      onClearError?.();
    }
    setIsJoinDialogOpen(true);
  };

  const handleCloseJoinDialog = () => {
    setIsJoinDialogOpen(false);
    if (online.errorCode === 'invalid_room_code') {
      onClearError?.();
    }
  };

  return (
    <div className="mt-4 border-t border-ui-border pt-4">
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
      ) : online.invitedRoomCode !== null ? (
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
              <AlertCircle aria-hidden="true" focusable="false" className="h-3.5 w-3.5 shrink-0" />
              <span>{t(`ticTacToe.online.errors.${online.errorCode}`)}</span>
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className="rounded-ui-md border border-ui-border bg-ui-surface p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-ui-text-muted">
                {t('ticTacToe.online.visibilityLabel')}
              </span>
              <div
                role="group"
                aria-label={t('ticTacToe.online.visibilityLabel')}
                className="inline-flex rounded-full border border-ui-border bg-ui-surface-muted p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={online.visibility === 'public'}
                  onClick={() => onChangeVisibility('public')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus motion-reduce:transition-none ${
                    online.visibility === 'public'
                      ? 'bg-ui-surface text-ui-text shadow-xs ring-1 ring-ui-border'
                      : 'text-ui-text-muted hover:text-ui-text'
                  }`}
                >
                  <Globe aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                  <span>{t('ticTacToe.online.visibilityPublic')}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={online.visibility === 'private'}
                  onClick={() => onChangeVisibility('private')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus motion-reduce:transition-none ${
                    online.visibility === 'private'
                      ? 'bg-ui-surface text-ui-text shadow-xs ring-1 ring-ui-border'
                      : 'text-ui-text-muted hover:text-ui-text'
                  }`}
                >
                  <Lock aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
                  <span>{t('ticTacToe.online.visibilityPrivate')}</span>
                </button>
              </div>
            </div>
            <p className="mt-2 text-xs leading-5 text-ui-text-muted">
              {online.visibility === 'public'
                ? t('ticTacToe.online.visibilityPublicHint')
                : t('ticTacToe.online.visibilityPrivateHint')}
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <Button
              variant="primary"
              onClick={() => onCreateRoom(online.visibility)}
              className="min-h-12! w-full px-5! py-3! text-sm! font-semibold tracking-wide shadow-md shadow-ui-accent/20 ring-1 ring-ui-action/20 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <Radio aria-hidden="true" focusable="false" className="h-4.5! w-4.5!" />
              {t('ticTacToe.online.createRoom')}
            </Button>

            <Button
              variant="secondary"
              aria-haspopup="dialog"
              onClick={handleOpenJoinDialog}
              className="min-h-12! w-full px-5! py-3! text-sm! font-semibold"
            >
              <LogIn aria-hidden="true" focusable="false" className="h-4.5! w-4.5!" />
              {t('ticTacToe.online.joinRoom')}
            </Button>
          </div>

          {!isJoinDialogOpen && online.errorCode && (
            <p
              role="alert"
              className="flex items-center justify-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
            >
              <AlertCircle aria-hidden="true" focusable="false" className="h-3.5 w-3.5 shrink-0" />
              <span>{t(`ticTacToe.online.errors.${online.errorCode}`)}</span>
            </p>
          )}

          <JoinRoomDialog
            isOpen={isJoinDialogOpen}
            errorCode={online.errorCode}
            onJoinRoom={onJoinRoom}
            onClose={handleCloseJoinDialog}
          />
        </div>
      )}
    </div>
  );
}
