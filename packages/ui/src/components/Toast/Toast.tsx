import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, Info, TriangleAlert, X, type LucideIcon } from 'lucide-react';
import { ToastContext, type ToastContextValue, type ToastVariant } from './toastContext';

const TOAST_DURATION_MS = 2200;

type ToastItem = {
  id: number;
  message: string;
  variant: ToastVariant;
};

type TimerEntry = {
  timeoutId: number | null;
  remaining: number;
  startedAt: number;
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, TimerEntry>>(new Map());

  const dismiss = useCallback((id: number) => {
    const entry = timersRef.current.get(id);
    if (entry?.timeoutId !== null && entry?.timeoutId !== undefined) {
      window.clearTimeout(entry.timeoutId);
    }
    timersRef.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const startTimer = useCallback(
    (id: number, duration: number) => {
      const existing = timersRef.current.get(id);
      if (existing?.timeoutId !== null && existing?.timeoutId !== undefined) {
        window.clearTimeout(existing.timeoutId);
      }
      const timeoutId = window.setTimeout(() => {
        dismiss(id);
      }, duration);
      timersRef.current.set(id, {
        timeoutId,
        remaining: duration,
        startedAt: Date.now(),
      });
    },
    [dismiss],
  );

  const pauseTimer = useCallback((id: number) => {
    const entry = timersRef.current.get(id);
    if (!entry || entry.timeoutId === null) return;
    window.clearTimeout(entry.timeoutId);
    entry.remaining = Math.max(0, entry.remaining - (Date.now() - entry.startedAt));
    entry.timeoutId = null;
  }, []);

  const resumeTimer = useCallback(
    (id: number) => {
      const entry = timersRef.current.get(id);
      if (!entry || entry.timeoutId !== null) return;
      startTimer(id, entry.remaining);
    },
    [startTimer],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const entry of timers.values()) {
        if (entry.timeoutId !== null) {
          window.clearTimeout(entry.timeoutId);
        }
      }
      timers.clear();
    };
  }, []);

  const pushToast = useCallback(
    (message: string, variant: ToastVariant) => {
      const id = nextIdRef.current++;
      setToasts((current) => [...current, { id, message, variant }]);
      startTimer(id, TOAST_DURATION_MS);
      return id;
    },
    [startTimer],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      success: (message: string) => pushToast(message, 'success'),
      error: (message: string) => pushToast(message, 'error'),
      info: (message: string) => pushToast(message, 'info'),
      dismiss,
    }),
    [dismiss, pushToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport
        toasts={toasts}
        onDismiss={dismiss}
        onPause={pauseTimer}
        onResume={resumeTimer}
      />
    </ToastContext.Provider>
  );
}

type ToastViewportProps = {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
  onPause: (id: number) => void;
  onResume: (id: number) => void;
};

function ToastViewport({ toasts, onDismiss, onPause, onResume }: ToastViewportProps) {
  if (toasts.length === 0) {
    return null;
  }

  const variants: Record<ToastVariant, string> = {
    success: 'border-ui-success/30 text-ui-success ring-ui-success/20',
    error: 'border-ui-error/30 text-ui-error ring-ui-error/20',
    info: 'border-ui-border text-ui-text ring-ui-border/20',
  };

  const iconStyles: Record<ToastVariant, string> = {
    success: 'bg-ui-success/15 text-ui-success',
    error: 'bg-ui-error/15 text-ui-error',
    info: 'bg-ui-action text-ui-on-action',
  };

  const icons: Record<ToastVariant, LucideIcon> = {
    success: Check,
    error: TriangleAlert,
    info: Info,
  };

  const viewport = (
    <div className="pointer-events-none fixed right-5 top-5 z-50 flex max-w-[calc(100vw-2.5rem)] flex-col gap-3">
      {toasts.map((toast) => {
        const Icon = icons[toast.variant];
        const isError = toast.variant === 'error';

        return (
          <div
            key={toast.id}
            onMouseEnter={() => onPause(toast.id)}
            onMouseLeave={() => onResume(toast.id)}
            onFocusCapture={() => onPause(toast.id)}
            onBlurCapture={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                onResume(toast.id);
              }
            }}
            className={`pointer-events-auto flex items-center gap-3 rounded-ui-lg border bg-ui-surface px-4 py-3 text-sm font-medium shadow-ui-card ring-1 backdrop-blur-sm ${variants[toast.variant]}`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${iconStyles[toast.variant]}`}
            >
              <Icon aria-hidden="true" focusable="false" className="h-4 w-4" />
            </span>
            <span
              role={isError ? 'alert' : 'status'}
              aria-live={isError ? undefined : 'polite'}
              className="min-w-0 flex-1"
            >
              {toast.message}
            </span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="ms-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-ui-sm text-current/80 transition-colors hover:bg-current/10 hover:text-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus motion-reduce:transition-none"
            >
              <X aria-hidden="true" focusable="false" className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(viewport, document.body) : viewport;
}
