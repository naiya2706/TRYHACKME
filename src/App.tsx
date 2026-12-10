import { ArrowDown, ArrowUp, FileText, History, Keyboard, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BriefView } from './components/BriefView';
import { HistoryDrawer } from './components/HistoryDrawer';
import { InputPanel } from './components/InputPanel';
import { ThemeToggle } from './components/ThemeToggle';
import { Toast } from './components/Toast';
import { useBriefStore } from './hooks/useBriefStore';
import { useHotkeys } from './hooks/useHotkeys';
import { copyToClipboard, toMarkdown } from './lib/exporters';
import type { SamplePrompt } from './lib/samples';

const SHORTCUTS = [
  { keys: 'Ctrl / ⌘ + Enter', action: 'Generate brief' },
  { keys: 'Ctrl / ⌘ + Shift + C', action: 'Copy brief as Markdown' },
  { keys: 'Ctrl / ⌘ + K', action: 'Focus request input' },
  { keys: '?', action: 'Toggle shortcuts guide' },
];

export function App() {
  const { state, dispatch, generate, openHistoryItem } = useBriefStore();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const shortcutsPopoverRef = useRef<HTMLDivElement | null>(null);
  const briefWorkspaceRef = useRef<HTMLDivElement | null>(null);
  const skipNextLiveRef = useRef(false);
  const [briefVisible, setBriefVisible] = useState(false);

  useEffect(() => {
    const target = briefWorkspaceRef.current;
    if (!target || !state.activeBrief || typeof IntersectionObserver === 'undefined') {
      setBriefVisible(false);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setBriefVisible(entry.isIntersecting),
      { rootMargin: '0px 0px -70% 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [state.activeBrief?.id]);

  const scrollToSection = useCallback((targetId: string) => {
    const target = document.getElementById(targetId);
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
  }, []);

  const scrollToBrief = useCallback(() => {
    if (window.innerWidth < 1024) {
      window.requestAnimationFrame(() => scrollToSection('brief-workspace'));
    }
  }, [scrollToSection]);

  useEffect(() => {
    if (!state.liveMode) return;
    if (skipNextLiveRef.current) {
      skipNextLiveRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      if (state.inputText.trim()) {
        generate(state.inputText, undefined, true);
      } else {
        dispatch({ type: 'NEW_DRAFT' });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [state.inputText, state.liveMode, generate, dispatch]);

  const supportsPopover =
    typeof HTMLElement !== 'undefined' &&
    typeof HTMLElement.prototype.showPopover === 'function';

  useEffect(() => {
    const el = shortcutsPopoverRef.current as (HTMLDivElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    }) | null;
    if (!el || !supportsPopover) return;

    try {
      if (shortcutsOpen && !el.matches(':popover-open')) {
        el.showPopover();
      } else if (!shortcutsOpen && el.matches(':popover-open')) {
        el.hidePopover();
      }
      el.style.removeProperty('display');
    } catch {
      el.style.display = shortcutsOpen ? 'block' : 'none';
    }
  }, [shortcutsOpen, supportsPopover]);

  useEffect(() => {
    const el = shortcutsPopoverRef.current;
    if (!el) return;
    const onToggle = (e: Event) => {
      const toggleEvent = e as Event & { newState?: string };
      if (toggleEvent.newState === 'closed') {
        setShortcutsOpen(false);
      }
    };
    el.addEventListener('toggle', onToggle);
    return () => el.removeEventListener('toggle', onToggle);
  }, []);

  const handleGenerate = useCallback(() => {
    if (!state.inputText.trim()) return;
    generate(state.inputText);
    scrollToBrief();
  }, [state.inputText, generate, scrollToBrief]);

  const handleCopyMarkdown = useCallback(async () => {
    if (!state.activeBrief) return;
    const ok = await copyToClipboard(toMarkdown(state.activeBrief));
    setToastMessage(ok ? 'Copied ✓' : 'Clipboard blocked — try Download .md');
  }, [state.activeBrief]);

  const handleFocusInput = useCallback(() => {
    textareaRef.current?.focus();
  }, []);

  const handleToggleHelp = useCallback(() => {
    setShortcutsOpen((prev) => !prev);
  }, []);

  useHotkeys({
    onGenerate: handleGenerate,
    onCopyMarkdown: handleCopyMarkdown,
    onFocusInput: handleFocusInput,
    onToggleHelp: handleToggleHelp,
  });

  const handleSelectSample = useCallback(
    (sample: SamplePrompt) => {
      skipNextLiveRef.current = true;
      generate(sample.text, sample.title, false);
      scrollToBrief();
    },
    [generate, scrollToBrief]
  );

  const handleClearInput = useCallback(() => {
    skipNextLiveRef.current = true;
    dispatch({ type: 'NEW_DRAFT' });
    textareaRef.current?.focus();
  }, [dispatch]);

  return (
    <div className="app-shell min-h-dvh flex flex-col">
      <div className="mesh-backdrop" aria-hidden="true">
        <div className="ambient-bubbles">
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>

      <header className="app-ui w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-3">
        <div className="glass-panel app-header px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0"
              style={{
                background: 'linear-gradient(135deg, var(--accent-start), var(--accent-end))',
              }}
              aria-hidden="true"
            >
              <FileText className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)]">
                  BriefReady
                </h1>
                <span
                  className="hidden sm:inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-fg)' }}
                >
                  Zero-guessing brief engine
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] truncate">
                Turn vague requests into quote-backed briefs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              aria-label="Brief history"
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
              style={{
                background: 'var(--bg-subtle)',
                borderColor: 'var(--border-glass)',
                color: 'var(--text-primary)',
              }}
            >
              <History className="w-3.5 h-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
              <span className="history-label">History</span>
              {state.history.length > 0 && (
                <span
                  className="rounded-full px-1.5 py-0.2 text-[11px] font-semibold tabular-nums"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-fg)' }}
                >
                  {state.history.length}
                </span>
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShortcutsOpen((prev) => !prev)}
                aria-expanded={shortcutsOpen}
                aria-label="Keyboard shortcuts"
                title="Keyboard shortcuts (?)"
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium border cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                style={{
                  background: 'var(--bg-subtle)',
                  borderColor: 'var(--border-glass)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden md:inline">?</span>
              </button>

              <div
                ref={shortcutsPopoverRef}
                popover="auto"
                role="dialog"
                aria-label="Keyboard shortcuts"
                className="native-popover fixed top-20 right-4 sm:right-8 z-50 w-72 p-4"
                style={
                  supportsPopover
                    ? undefined
                    : { display: shortcutsOpen ? 'block' : 'none' }
                }
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold">Keyboard shortcuts</span>
                  <button
                    type="button"
                    onClick={() => setShortcutsOpen(false)}
                    aria-label="Close shortcuts"
                    className="p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
                <ul className="space-y-2 text-xs">
                  {SHORTCUTS.map((item) => (
                    <li
                      key={item.keys}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="text-[var(--text-secondary)]">{item.action}</span>
                      <kbd
                        className="rounded-md px-2 py-0.5 font-mono text-[11px] border shrink-0"
                        style={{
                          background: 'var(--bg-subtle)',
                          borderColor: 'var(--border-glass)',
                        }}
                      >
                        {item.keys}
                      </kbd>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-3 sm:py-4">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(330px,430px)_minmax(0,1fr)] gap-5 items-start">
          <InputPanel
            value={state.inputText}
            liveMode={state.liveMode}
            textareaRef={textareaRef}
            onChange={(text) => dispatch({ type: 'SET_INPUT', text })}
            onGenerate={handleGenerate}
            onToggleLiveMode={(enabled) =>
              dispatch({ type: 'SET_LIVE_MODE', enabled })
            }
            onSelectSample={handleSelectSample}
            onClear={handleClearInput}
          />

          <div
            id="brief-workspace"
            ref={briefWorkspaceRef}
            className="min-w-0 scroll-mt-5"
          >
            <BriefView
              brief={state.activeBrief}
              onUpdateTitle={(title) => dispatch({ type: 'UPDATE_TITLE', title })}
              onUpdateNotes={(notes) => dispatch({ type: 'UPDATE_NOTES', notes })}
              onEditConfirmed={(id, text) =>
                dispatch({ type: 'EDIT_CONFIRMED', id, text })
              }
              onEditUnclear={(id, text) =>
                dispatch({ type: 'EDIT_UNCLEAR', id, text })
              }
              onEditMissing={(id, text) =>
                dispatch({ type: 'EDIT_MISSING', id, text })
              }
              onEditDeliverable={(id, text) =>
                dispatch({ type: 'EDIT_DELIVERABLE', id, text })
              }
              onToggleDeliverable={(id) =>
                dispatch({ type: 'TOGGLE_DELIVERABLE', id })
              }
              onEditQuestion={(id, text) =>
                dispatch({ type: 'EDIT_QUESTION', id, text })
              }
              onReorderQuestion={(fromIndex, toIndex) =>
                dispatch({ type: 'REORDER_QUESTION', fromIndex, toIndex })
              }
              onAddItem={(section, text) =>
                dispatch({ type: 'ADD_ITEM', section, text })
              }
              onDeleteItem={(section, id, label) =>
                dispatch({ type: 'DELETE_ITEM', section, id, label })
              }
              onMoveItem={(from, to, id) =>
                dispatch({ type: 'MOVE_ITEM', from, to, id })
              }
              onToast={(msg) => setToastMessage(msg)}
            />
          </div>
        </div>
      </main>

      <footer className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 text-center">
        <p className="text-xs text-[var(--text-muted)]">
          BriefReady drafts a brief from your text only. It never guesses missing details - confirm
          them with your client.
        </p>
      </footer>

      <HistoryDrawer
        open={historyOpen}
        history={state.history}
        activeId={state.activeBrief?.id ?? null}
        onClose={() => setHistoryOpen(false)}
        onSelect={(id) => {
          skipNextLiveRef.current = true;
          openHistoryItem(id);
        }}
        onRename={(id, title) => dispatch({ type: 'RENAME_HISTORY', id, title })}
        onDelete={(id) => dispatch({ type: 'DELETE_HISTORY', id })}
        onNewDraft={() => {
          skipNextLiveRef.current = true;
          dispatch({ type: 'NEW_DRAFT' });
        }}
      />

      <Toast
        message={toastMessage}
        undoSnapshot={state.undoSnapshot}
        onDismissMessage={() => setToastMessage(null)}
        onUndo={() => dispatch({ type: 'RESTORE_UNDO' })}
        onDismissUndo={() => dispatch({ type: 'CLEAR_UNDO' })}
      />

      {state.activeBrief && (
        <button
          type="button"
          className="app-ui mobile-jump-control"
          onClick={() => scrollToSection(briefVisible ? 'input-panel' : 'brief-workspace')}
          aria-label={briefVisible ? 'Back to input' : 'Jump to brief'}
        >
          {briefVisible ? (
            <><ArrowUp className="w-4 h-4" aria-hidden="true" /> Back to input</>
          ) : (
            <><ArrowDown className="w-4 h-4" aria-hidden="true" /> Jump to brief</>
          )}
        </button>
      )}
    </div>
  );
}

export default App;
