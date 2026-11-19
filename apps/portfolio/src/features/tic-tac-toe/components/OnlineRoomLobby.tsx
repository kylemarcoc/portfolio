import { AlertCircle, LogIn, Radio } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@portfolio/ui';
import type { OnlineRoomState } from '../types/tic-tac-toe.types';

interface OnlineRoomLobbyProps {
  online: OnlineRoomState;
  onCreateRoom: () => string | null;
  onJoinRoom: (roomCode: string) => boolean;
}

/** Pre-room action area for creating an online room or joining an invited room. */
export function OnlineRoomLobby({ online, onCreateRoom, onJoinRoom }: OnlineRoomLobbyProps) {
  const { t } = useTranslation();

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
              <AlertCircle aria-hidden="true" focusable="false" className="h-3.5 w-3.5 shrink-0" />
              <span>{t(`ticTacToe.online.errors.${online.errorCode}`)}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
