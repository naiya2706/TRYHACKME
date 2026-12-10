import { CheckCircle2, RotateCcw, X } from 'lucide-react';
import { useEffect } from 'react';
import type { UndoSnapshot } from '../hooks/useBriefStore';

type ToastProps = {
  message: string | null;
  undoSnapshot: UndoSnapshot | null;
  onDismissMessage: () => void;
  onUndo: () => void;
  onDismissUndo: () => void;
};

export function Toast({
  message,
  undoSnapshot,
  onDismissMessage,
  onUndo,
  onDismissUndo,
}: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onDismissMessage, 2800);
    return () => window.clearTimeout(timer);
  }, [message, onDismissMessage]);

  useEffect(() => {
    if (!undoSnapshot) return;
    const timer = window.setTimeout(onDismissUndo, 5000);
    return () => window.clearTimeout(timer);
  }, [undoSnapshot, onDismissUndo]);

  if (!message && !undoSnapshot) {
    return <div aria-live="polite" className="sr-only" />;
  }

  return (
    <div
      aria-live="polite"
      className="app-ui toast-stack fixed z-50 flex flex-col gap-2.5 max-w-[calc(100vw-2rem)] sm:max-w-[calc(100vw-2.5rem)]"
    >
      {undoSnapshot && (
        <div
          role="status"
          className="glass-panel flex items-center gap-3 px-4 py-2.5 text-sm shadow-lg"
          style={{ background: 'var(--bg-glass-strong)' }}
        >
          <span className="text-[var(--text-primary)]">
            Removed <strong className="font-medium">{undoSnapshot.label}</strong>
          </span>
          <button
            type="button"
            onClick={onUndo}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors"
            style={{
              background: 'var(--accent-soft)',
              color: 'var(--accent-fg)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Undo
          </button>
          <button
            type="button"
            onClick={onDismissUndo}
            aria-label="Dismiss undo notification"
            className="p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {message && (
        <div
          role="status"
          className="glass-panel flex items-center gap-2 px-4 py-2.5 text-sm font-medium shadow-lg"
          style={{
            background: 'var(--bg-glass-strong)',
            borderColor: 'var(--green-border)',
          }}
        >
          <CheckCircle2
            className="w-4 h-4 shrink-0"
            style={{ color: 'var(--green-fg)' }}
            aria-hidden="true"
          />
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}
