import { ArrowRightLeft, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export type MoveOption = {
  target: 'confirmed' | 'unclear' | 'missing';
  label: string;
};

type EditableItemProps = {
  id: string;
  text: string;
  edited?: boolean;
  isHighlighted?: boolean;
  isFlashing?: boolean;
  onSave: (newText: string) => void;
  onDelete: () => void;
  onHover?: (hovered: boolean) => void;
  moveOptions?: MoveOption[];
  onMove?: (target: 'confirmed' | 'unclear' | 'missing') => void;
  leading?: ReactNode;
  children?: ReactNode;
};

export function EditableItem({
  id,
  text,
  edited,
  isHighlighted,
  isFlashing,
  onSave,
  onDelete,
  onHover,
  moveOptions,
  onMove,
  leading,
  children,
}: EditableItemProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);
  const [moveMenuOpen, setMoveMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraft(text);
  }, [text]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  useEffect(() => {
    if (!moveMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMoveMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [moveMenuOpen]);

  const commitEdit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== text) {
      onSave(trimmed);
    } else {
      setDraft(text);
    }
    setEditing(false);
  };

  return (
    <div
      data-item-id={id}
      data-edited={edited ? 'true' : 'false'}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      className={`group rounded-xl p-3 border transition-all ${
        isFlashing ? 'flash-highlight' : ''
      }`}
      style={{
        background: isHighlighted ? 'var(--accent-soft)' : 'var(--bg-subtle)',
        borderColor: isHighlighted ? 'var(--accent-start)' : 'var(--border-glass)',
      }}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 flex-1 min-w-0">
          {leading && <div className="pt-0.5 shrink-0">{leading}</div>}

          <div className="flex-1 min-w-0 space-y-1.5">
            {editing ? (
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commitEdit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitEdit();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setDraft(text);
                    setEditing(false);
                  }
                }}
                aria-label="Edit item text"
                className="select-text w-full rounded-lg px-2.5 py-1 text-sm border"
                style={{
                  background: 'var(--bg-base)',
                  borderColor: 'var(--accent-start)',
                  color: 'var(--text-primary)',
                }}
              />
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  role="button"
                  tabIndex={0}
                  onClick={() => setEditing(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setEditing(true);
                    }
                  }}
                  title="Click or press Enter to edit"
                  className="select-text text-sm font-medium text-[var(--text-primary)] cursor-text rounded px-0.5 -mx-0.5 hover:bg-[var(--bg-hover)] transition-colors break-words"
                >
                  {text}
                </span>

                {edited && (
                  <span
                    className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                    style={{
                      background: 'var(--accent-soft)',
                      color: 'var(--accent-fg)',
                    }}
                  >
                    edited
                  </span>
                )}
              </div>
            )}

            {children}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`Edit "${text}"`}
            title="Edit"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {moveOptions && moveOptions.length > 0 && onMove && (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMoveMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={moveMenuOpen}
                aria-label={`Move "${text}" to another section`}
                title="Move to section"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {moveMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1 w-44 rounded-xl p-1.5 border z-30 shadow-lg"
                  style={{
                    background: 'var(--bg-glass-strong)',
                    borderColor: 'var(--border-glass)',
                  }}
                >
                  {moveOptions.map((opt) => (
                    <button
                      key={opt.target}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMoveMenuOpen(false);
                        onMove(opt.target);
                      }}
                      className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete "${text}"`}
            title="Delete"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--rose-fg)] hover:bg-[var(--rose-bg)] cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
