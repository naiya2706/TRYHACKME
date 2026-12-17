import { Check, Clock, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { BriefRecord } from '../hooks/useBriefStore';
import { getScoreStatus } from './ScoreRing';

type HistoryDrawerProps = {
  open: boolean;
  history: BriefRecord[];
  activeId: string | null;
  onClose: () => void;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onNewDraft: () => void;
};

export function HistoryDrawer({
  open,
  history,
  activeId,
  onClose,
  onSelect,
  onRename,
  onDelete,
  onNewDraft,
}: HistoryDrawerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingId) {
          setEditingId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, editingId, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-drawer-title"
    >
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className="app-ui history-drawer relative z-10 w-full max-w-md h-dvh glass-panel rounded-none sm:rounded-l-3xl p-5 flex flex-col gap-4 overflow-hidden"
        style={{ background: 'var(--bg-glass-strong)' }}
      >
        <div
          className="flex items-center justify-between pb-3 border-b"
          style={{ borderColor: 'var(--border-glass)' }}
        >
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--accent-fg)]" aria-hidden="true" />
            <h2 id="history-drawer-title" className="text-base font-semibold">
              Brief History
            </h2>
            <span
              className="rounded-full px-2 py-0.5 text-xs font-medium"
              style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
            >
              {history.length}/20
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onNewDraft();
                onClose();
              }}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-fg)' }}
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              New
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close history drawer"
              className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {history.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-2">
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                No saved briefs yet
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Generated briefs are automatically saved locally for quick access.
              </p>
            </div>
          ) : (
            history.map((item) => {
              const isActive = item.id === activeId;
              const isEditing = editingId === item.id;
              const status = getScoreStatus(item.completeness);
              const dateText = new Date(item.updatedAt || item.createdAt).toLocaleString(
                undefined,
                {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                }
              );

              return (
                <div
                  key={item.id}
                  className="rounded-2xl p-3.5 border transition-colors"
                  style={{
                    background: isActive ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                    borderColor: isActive ? 'var(--accent-start)' : 'var(--border-glass)',
                  }}
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        onRename(item.id, draftTitle);
                        setEditingId(null);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        aria-label="Rename brief"
                        className="select-text flex-1 min-w-0 rounded-lg px-2.5 py-1 text-sm border"
                        style={{
                          background: 'var(--bg-base)',
                          borderColor: 'var(--accent-start)',
                          color: 'var(--text-primary)',
                        }}
                      />
                      <button
                        type="submit"
                        aria-label="Save title"
                        className="p-1.5 rounded-lg text-[var(--green-fg)] hover:bg-[var(--green-bg)] cursor-pointer"
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(item.id);
                          onClose();
                        }}
                        className="select-text text-left flex-1 min-w-0 cursor-pointer space-y-1"
                      >
                        <div className="font-semibold text-sm text-[var(--text-primary)] truncate">
                          {item.title || 'Untitled Brief'}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                          <span>{dateText}</span>
                          <span>·</span>
                          <span
                            className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums"
                            style={{ background: status.bg, color: status.color }}
                          >
                            {item.completeness}%
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setDraftTitle(item.title);
                          }}
                          aria-label={`Rename ${item.title}`}
                          title="Rename"
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item.id)}
                          aria-label={`Delete ${item.title}`}
                          title="Delete"
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--rose-fg)] hover:bg-[var(--rose-bg)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
