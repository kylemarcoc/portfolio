import { useId, useRef } from 'react';
import { UserPen, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, PopupDialog, TextInput } from '@portfolio/ui';
import { PLAYER_NAME_MAX_LENGTH } from '../constants/game-config';
import type { PlayerMark } from '../types/tic-tac-toe.types';
import { hexToRgba } from '../utils/game-engine';
import { PlayerColorPicker } from './PlayerColorPicker';
import { PlayerMarkIcon } from './PlayerMarkIcon';

export interface PlayerProfileDialogProps {
  isOpen: boolean;
  name: string;
  displayName: string;
  placeholder: string;
  color: string;
  mark: PlayerMark;
  description?: string;
  onNameChange: (name: string) => void;
  onColorChange: (color: string) => void;
  onClose: () => void;
}

/** Modal profile popup so players can update their name and color without expanding the board layout. */
export function PlayerProfileDialog({
  isOpen,
  name,
  displayName,
  placeholder,
  color,
  mark,
  description,
  onNameChange,
  onColorChange,
  onClose,
}: PlayerProfileDialogProps) {
  const { t } = useTranslation();
  const dialogId = useId();
  const nameInputId = useId();
  const doneButtonRef = useRef<HTMLButtonElement>(null);

  if (!isOpen) {
    return null;
  }

  const titleId = `${dialogId}-title`;
  const descriptionId = `${dialogId}-description`;

  return (
    <PopupDialog
      labelledBy={titleId}
      aria-describedby={descriptionId}
      closeLabel={t('ticTacToe.dialogs.editProfile.closeLabel')}
      onClose={onClose}
      initialFocusRef={doneButtonRef}
      overlayClassName="flex items-center justify-center p-4"
      backdropClassName="bg-ui-overlay/50 backdrop-blur-[2px]"
      panelClassName="w-full max-w-sm rounded-ui-lg border border-ui-border bg-ui-surface p-6 text-ui-text shadow-ui-dialog"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border"
            style={{
              backgroundColor: hexToRgba(color, 0.14),
              borderColor: hexToRgba(color, 0.4),
              color,
            }}
          >
            <UserPen focusable="false" className="h-5 w-5" strokeWidth={2.25} />
          </span>
          <h2 id={titleId} className="font-serif text-xl font-medium tracking-tight text-ui-text">
            {t('ticTacToe.dialogs.editProfile.title')}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t('ticTacToe.dialogs.editProfile.closeLabel')}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ui-text-muted transition hover:bg-ui-surface-muted hover:text-ui-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus motion-reduce:transition-none"
        >
          <X aria-hidden="true" focusable="false" className="h-4.5 w-4.5" />
        </button>
      </div>

      <p id={descriptionId} className="mt-3 text-sm leading-6 text-ui-text-muted">
        {description ?? t('ticTacToe.dialogs.editProfile.description')}
      </p>

      <div
        className="mt-4 flex items-center gap-2.5 rounded-ui-md border border-ui-border bg-ui-surface-muted/70 px-3 py-2.5"
        style={{ borderLeftWidth: '3px', borderLeftColor: color }}
      >
        <span
          aria-hidden="true"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border"
          style={{
            backgroundColor: hexToRgba(color, 0.14),
            borderColor: hexToRgba(color, 0.4),
          }}
        >
          <PlayerMarkIcon mark={mark} color={color} sizeClassName="h-4 w-4" strokeWidth={14} />
        </span>
        <span className="truncate text-sm font-semibold text-ui-text" title={displayName}>
          {displayName}
        </span>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onClose();
        }}
        className="mt-4 space-y-4"
      >
        <div>
          <label
            htmlFor={nameInputId}
            className="mb-1.5 block text-xs font-medium text-ui-text-muted"
          >
            {t('ticTacToe.dialogs.editProfile.nameLabel')}
          </label>
          <TextInput
            id={nameInputId}
            type="text"
            maxLength={PLAYER_NAME_MAX_LENGTH}
            value={name}
            placeholder={placeholder}
            onChange={(event) => onNameChange(event.target.value)}
            className="min-h-10 py-1.5 text-sm"
          />
        </div>

        <PlayerColorPicker color={color} playerLabel={displayName} onColorChange={onColorChange} />

        <div className="flex justify-end pt-2">
          <Button
            ref={doneButtonRef}
            type="submit"
            variant="primary"
            className="min-h-10! px-4! py-2! text-xs!"
          >
            {t('ticTacToe.dialogs.editProfile.done')}
          </Button>
        </div>
      </form>
    </PopupDialog>
  );
}
