import { useId, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, LogIn, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, PopupDialog, TextInput } from '@portfolio/ui';
import type { OnlineConnectionErrorCode } from '../types/tic-tac-toe.types';

export interface JoinRoomDialogProps {
  isOpen: boolean;
  errorCode: OnlineConnectionErrorCode | null;
  onJoinRoom: (roomCode: string) => boolean;
  onClose: () => void;
}

/** Modal dialog for joining an online Tic Tac Toe room via room code or pasted invite link. */
export function JoinRoomDialog({ isOpen, errorCode, onJoinRoom, onClose }: JoinRoomDialogProps) {
  const { t } = useTranslation();
  const [roomInput, setRoomInput] = useState('');
  const dialogId = useId();
  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) {
    return null;
  }

  const titleId = `${dialogId}-title`;
  const descriptionId = `${dialogId}-description`;

  const handleClose = () => {
    setRoomInput('');
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (onJoinRoom(roomInput)) {
      setRoomInput('');
      onClose();
    }
  };

  return (
    <PopupDialog
      labelledBy={titleId}
      aria-describedby={descriptionId}
      closeLabel={t('ticTacToe.dialogs.joinRoom.closeLabel')}
      onClose={handleClose}
      initialFocusRef={inputRef}
      overlayClassName="flex items-center justify-center p-4"
      backdropClassName="bg-ui-overlay/50 backdrop-blur-[2px]"
      panelClassName="w-full max-w-sm rounded-ui-lg border border-ui-border bg-ui-surface p-6 text-ui-text shadow-ui-dialog"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ui-accent/35 bg-ui-accent/12 text-ui-accent"
          >
            <LogIn focusable="false" className="h-5 w-5" strokeWidth={2.25} />
          </span>
          <h2 id={titleId} className="font-serif text-xl font-medium tracking-tight text-ui-text">
            {t('ticTacToe.dialogs.joinRoom.title')}
          </h2>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label={t('ticTacToe.dialogs.joinRoom.closeLabel')}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ui-text-muted transition hover:bg-ui-surface-muted hover:text-ui-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus motion-reduce:transition-none"
        >
          <X aria-hidden="true" focusable="false" className="h-4.5 w-4.5" />
        </button>
      </div>

      <p id={descriptionId} className="mt-3 text-sm leading-6 text-ui-text-muted">
        {t('ticTacToe.dialogs.joinRoom.description')}
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor={inputId} className="mb-1.5 block text-xs font-medium text-ui-text-muted">
            {t('ticTacToe.online.roomCodeLabel')}
          </label>
          <TextInput
            ref={inputRef}
            id={inputId}
            type="text"
            value={roomInput}
            placeholder={t('ticTacToe.online.roomCodePlaceholder')}
            onChange={(event) => setRoomInput(event.target.value)}
            aria-invalid={errorCode === 'invalid_room_code' || undefined}
            aria-describedby={errorCode ? errorId : undefined}
            className="min-h-11 font-mono text-sm"
          />
        </div>

        {errorCode && (
          <p
            id={errorId}
            role="alert"
            className="flex items-start gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            <AlertCircle
              aria-hidden="true"
              focusable="false"
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
            />
            <span>{t(`ticTacToe.online.errors.${errorCode}`)}</span>
          </p>
        )}

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            onClick={handleClose}
            className="min-h-10! px-4! py-2! text-xs!"
          >
            {t('ticTacToe.dialogs.joinRoom.cancel')}
          </Button>
          <Button type="submit" variant="primary" className="min-h-10! px-4! py-2! text-xs!">
            <LogIn aria-hidden="true" focusable="false" className="h-4 w-4" />
            {t('ticTacToe.online.joinRoom')}
          </Button>
        </div>
      </form>
    </PopupDialog>
  );
}
