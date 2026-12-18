import { ArrowDown, ArrowUp, FileText, History, HelpCircle, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BriefView } from './components/BriefView';
import { BriefSaathi } from './components/BriefSaathi';
import { BubbleCursor } from './components/BubbleCursor';
import { GuidedTutorial } from './components/GuidedTutorial';
import { HistoryDrawer } from './components/HistoryDrawer';
import { InputPanel } from './components/InputPanel';
import { Toast } from './components/Toast';
import { useBriefStore } from './hooks/useBriefStore';
import { markInternalCopy } from './lib/clipboard';
import { DEFAULT_REQUEST_SAMPLE } from './lib/samples';
import { hasCompletedTutorial, markTutorialComplete } from './lib/onboarding';
import { isClientConfirmationReply, parseClientConfirmation } from './lib/replyFormat';

export function App() {
  const { state, dispatch, generate, openHistoryItem } = useBriefStore();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const briefWorkspaceRef = useRef<HTMLDivElement | null>(null);
  const skipNextLiveRef = useRef(false);
  const tutorialStartedRef = useRef(false);
  const [briefVisible, setBriefVisible] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialKey, setTutorialKey] = useState(0);

  useEffect(() => {
    if (state.storageRecovered) {
      setToastMessage('Corrupted saved data was reset safely. Your app is ready to use.');
    }
  }, [state.storageRecovered]);

  useEffect(() => {
    if (tutorialStartedRef.current) return;
    tutorialStartedRef.current = true;
    if (hasCompletedTutorial()) {
      if (state.activeBrief?.transient) {
        dispatch({ type: 'NEW_DRAFT' });
      }
      return;
    }
    if (!state.activeBrief) generate(DEFAULT_REQUEST_SAMPLE, undefined, false, true);
    setTutorialOpen(true);
  }, [dispatch, generate, state.activeBrief]);

  const finishTutorial = useCallback(() => {
    markTutorialComplete();
    setTutorialOpen(false);
    if (state.activeBrief?.transient) {
      dispatch({ type: 'NEW_DRAFT' });
    }
  }, [dispatch, state.activeBrief?.transient]);

  const replayTutorial = useCallback(() => {
    if (!state.activeBrief) generate(DEFAULT_REQUEST_SAMPLE, undefined, false, true);
    setTutorialKey((current) => current + 1);
    setTutorialOpen(true);
  }, [generate, state.activeBrief]);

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
    if (window.innerWidth < 1280) {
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

  const handleGenerate = useCallback(() => {
    if (!state.inputText.trim()) return;
    generate(state.inputText);
    scrollToBrief();
  }, [state.inputText, generate, scrollToBrief]);

  const handleTryExample = useCallback((text: string) => {
    if (state.liveMode) skipNextLiveRef.current = true;
    generate(text);
    scrollToBrief();
  }, [generate, scrollToBrief, state.liveMode]);

  const handleClearInput = useCallback(() => {
    skipNextLiveRef.current = true;
    dispatch({ type: 'NEW_DRAFT' });
    textareaRef.current?.focus();
  }, [dispatch]);

  return (
    <div
      className="app-shell min-h-dvh flex flex-col"
      onCopyCapture={(event) => {
        const target = event.target;
        const selectedText =
          target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement
            ? target.value.slice(
                target.selectionStart ?? 0,
                target.selectionEnd ?? 0
              )
            : window.getSelection()?.toString() ?? '';
        if (selectedText) markInternalCopy(event.clipboardData, selectedText);
      }}
    >
      <a className="skip-link" href="#main-content">Skip to main content</a>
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
      <BubbleCursor />

      <header className="app-ui w-full max-w-[1800px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-3">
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

          <div data-tour="header-tools" className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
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

            <button
              type="button"
              onClick={replayTutorial}
              aria-label="Replay tutorial"
              title="Replay tutorial"
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              style={{ borderColor: 'var(--border-glass)', background: 'var(--bg-subtle)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Replay tutorial</span>
            </button>

            <button
              type="button"
              onClick={() => setToastMessage('Help and support will be available in a future update.')}
              aria-label="Help"
              title="Help"
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              style={{ borderColor: 'var(--border-glass)', background: 'var(--bg-subtle)' }}
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Help</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-[1800px] mx-auto px-4 sm:px-6 py-3 sm:py-4">
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(380px,520px)_minmax(0,1fr)] gap-5 items-start">
          <InputPanel
            value={state.inputText}
            liveMode={state.liveMode}
            textareaRef={textareaRef}
            onChange={(text) => dispatch({ type: 'SET_INPUT', text })}
            onGenerate={handleGenerate}
            onToggleLiveMode={(enabled) =>
              dispatch({ type: 'SET_LIVE_MODE', enabled })
            }
            onClear={handleClearInput}
            onTryExample={handleTryExample}
            onBlockInternalPaste={() =>
              setToastMessage('Text copied from this app can’t be pasted back here.')
            }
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
              onMergeReply={(reply) => {
                if (isClientConfirmationReply(reply)) {
                  try {
                    parseClientConfirmation(reply);
                  } catch (error) {
                    setToastMessage(
                      error instanceof Error
                        ? error.message
                        : 'This client confirmation could not be read.'
                    );
                    return false;
                  }
                }
                if (state.liveMode) skipNextLiveRef.current = true;
                dispatch({ type: 'MERGE_CLIENT_REPLY', reply });
                return true;
              }}
              onRestore={(brief) => dispatch({ type: 'IMPORT_BRIEF', brief })}
              onResolveConflict={(id, resolution) =>
                dispatch({ type: 'RESOLVE_CONFLICT', id, resolution })
              }
              onResolveClientConfirmation={(id, resolution) =>
                dispatch({ type: 'RESOLVE_CLIENT_CONFIRMATION', id, resolution })
              }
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

      <footer className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 py-5 text-center">
        <p className="text-xs text-[var(--text-muted)]">
          BriefReady drafts a brief from your text only. It never guesses missing details - confirm
          them with your client.
        </p>
        <p className="text-xs text-[var(--text-secondary)] mt-2">
          © 2026 PseudoCoders · BuildX Hackathon · Built by Harsh Savalia, Naiya Panchal, Khush Patel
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

      <BriefSaathi />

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

      {tutorialOpen && <GuidedTutorial key={tutorialKey} onFinish={finishTutorial} />}
    </div>
  );
}

export default App;
