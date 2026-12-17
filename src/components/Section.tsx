import { ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';

export type SectionAccent = 'indigo' | 'green' | 'amber' | 'rose';

type SectionProps = {
  id: string;
  title: string;
  count?: number;
  accent?: SectionAccent;
  icon?: ReactNode;
  defaultOpen?: boolean;
  onAdd?: (text: string) => void;
  addPlaceholder?: string;
  emptyText?: string;
  children: ReactNode;
  isEmpty?: boolean;
  tourId?: string;
  tourTarget?: 'header' | 'section';
};

const ACCENT_STYLES: Record<
  SectionAccent,
  { badgeBg: string; badgeFg: string; border: string }
> = {
  indigo: {
    badgeBg: 'var(--accent-soft)',
    badgeFg: 'var(--accent-fg)',
    border: 'var(--border-glass)',
  },
  green: {
    badgeBg: 'var(--green-bg)',
    badgeFg: 'var(--green-fg)',
    border: 'var(--green-border)',
  },
  amber: {
    badgeBg: 'var(--amber-bg)',
    badgeFg: 'var(--amber-fg)',
    border: 'var(--amber-border)',
  },
  rose: {
    badgeBg: 'var(--rose-bg)',
    badgeFg: 'var(--rose-fg)',
    border: 'var(--rose-border)',
  },
};

export function Section({
  id,
  title,
  count,
  accent = 'indigo',
  icon,
  defaultOpen = true,
  onAdd,
  addPlaceholder = 'Add item...',
  emptyText,
  children,
  isEmpty = false,
  tourId,
  tourTarget = 'header',
}: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  const styles = ACCENT_STYLES[accent];

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAdd) return;
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setDraft('');
    setAdding(false);
  };

  return (
    <section
      id={id}
      data-tour={tourTarget === 'section' ? tourId : undefined}
      aria-labelledby={`${id}-heading`}
      className="brief-section glass-card scroll-reveal overflow-hidden"
      style={{ borderColor: styles.border }}
    >
      <div
        data-tour={tourTarget === 'header' ? tourId : undefined}
        className="app-ui flex items-center justify-between gap-2 px-4 py-3.5 sm:px-5"
      >
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls={`${id}-body`}
          className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer group"
        >
          <span className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors">
            {open ? (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
          {icon && (
            <span className="shrink-0" style={{ color: styles.badgeFg }}>
              {icon}
            </span>
          )}
          <h3
            id={`${id}-heading`}
            className="text-[15px] font-semibold text-[var(--text-primary)] truncate"
          >
            {title}
          </h3>
          {typeof count === 'number' && (
            <span
              className="app-ui inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums shrink-0"
              style={{
                background: styles.badgeBg,
                color: styles.badgeFg,
              }}
            >
              {count}
            </span>
          )}
        </button>

        {onAdd && (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setAdding((prev) => !prev);
            }}
            aria-label={`Add item to ${title}`}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Add</span>
          </button>
        )}
      </div>

      {open && (
        <div
          id={`${id}-body`}
          data-empty={isEmpty ? 'true' : 'false'}
          className="px-4 pb-4 sm:px-5 sm:pb-5 space-y-2.5 border-t pt-3.5"
          style={{ borderColor: 'var(--border-glass)' }}
        >
          {isEmpty && emptyText ? (
            <p className="text-sm text-[var(--text-muted)] italic py-1">{emptyText}</p>
          ) : (
            children
          )}

          {adding && onAdd && (
            <form onSubmit={handleAddSubmit} className="flex items-center gap-2 pt-1">
              <input
                type="text"
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setAdding(false);
                    setDraft('');
                  }
                }}
                placeholder={addPlaceholder}
                aria-label={addPlaceholder}
                className="select-text flex-1 min-w-0 rounded-xl px-3 py-2 text-sm border"
                style={{
                  background: 'var(--bg-base)',
                  borderColor: 'var(--border-glass)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="submit"
                className="btn-accent rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setDraft('');
                }}
                className="rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
