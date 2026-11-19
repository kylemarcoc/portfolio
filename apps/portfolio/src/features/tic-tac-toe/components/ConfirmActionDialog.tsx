import { useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button, PopupDialog } from '@portfolio/ui';

export interface ConfirmActionDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  closeLabel: string;
  tone: 'danger' | 'neutral';
  icon: ReactNode;
  confirmIcon?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Accessible confirmation modal for destructive or disruptive Tic Tac Toe room actions. */
export function ConfirmActionDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel,
  closeLabel,
  tone,
  icon,
  confirmIcon,
  onConfirm,
  onCancel,
}: ConfirmActionDialogProps) {
  const dialogId = useId();
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  if (!isOpen) {
    return null;
  }

  const titleId = `${dialogId}-title`;
  const descriptionId = `${dialogId}-description`;

  const iconBadgeClassName =
    tone === 'danger'
      ? 'border-rose-500/35 bg-rose-500/12 text-rose-600 dark:text-rose-400'
      : 'border-ui-accent/35 bg-ui-accent/12 text-ui-accent';

  const confirmButtonClassName =
    tone === 'danger'
      ? 'min-h-10! border-rose-600! bg-rose-600! px-4! py-2! text-xs! text-white! hover:border-rose-700! hover:bg-rose-700! dark:border-rose-500! dark:bg-rose-600! dark:hover:bg-rose-500!'
      : 'min-h-10! px-4! py-2! text-xs!';

  return (
    <PopupDialog
      labelledBy={titleId}
      aria-describedby={descriptionId}
      closeLabel={closeLabel}
      onClose={onCancel}
      initialFocusRef={cancelButtonRef}
      overlayClassName="flex items-center justify-center p-4"
      backdropClassName="bg-ui-overlay/50 backdrop-blur-[2px]"
      panelClassName="w-full max-w-md rounded-ui-lg border border-ui-border bg-ui-surface p-6 text-ui-text shadow-ui-dialog"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${iconBadgeClassName}`}
          >
            {icon}
          </span>
          <h2 id={titleId} className="font-serif text-xl font-medium tracking-tight text-ui-text">
            {title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onCancel}
          aria-label={closeLabel}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ui-text-muted transition hover:bg-ui-surface-muted hover:text-ui-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus motion-reduce:transition-none"
        >
          <X aria-hidden="true" focusable="false" className="h-4.5 w-4.5" />
        </button>
      </div>

      <p id={descriptionId} className="mt-3 text-sm leading-6 text-ui-text-muted">
        {description}
      </p>

      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <Button
          ref={cancelButtonRef}
          variant="secondary"
          onClick={onCancel}
          className="min-h-10! px-4! py-2! text-xs!"
        >
          {cancelLabel}
        </Button>
        <Button variant="primary" onClick={onConfirm} className={confirmButtonClassName}>
          {confirmIcon}
          {confirmLabel}
        </Button>
      </div>
    </PopupDialog>
  );
}
