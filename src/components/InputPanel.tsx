import { ArrowRight, Eraser, Zap } from 'lucide-react';
import { useEffect, useRef, type RefObject } from 'react';
import { isInternalClipboardPaste } from '../lib/clipboard';
import { DEFAULT_REQUEST_SAMPLE, REQUEST_SAMPLES } from '../lib/samples';

type InputPanelProps = {
  value: string;
  liveMode: boolean;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (value: string) => void;
  onGenerate: () => void;
  onToggleLiveMode: (enabled: boolean) => void;
  onClear: () => void;
  onTryExample: (text: string) => void;
  onBlockInternalPaste: () => void;
};

export function InputPanel({
  value,
  liveMode,
  textareaRef,
  onChange,
  onGenerate,
  onToggleLiveMode,
  onClear,
  onTryExample,
  onBlockInternalPaste,
}: InputPanelProps) {
  const supportsFieldSizing = useRef<boolean | null>(null);

  useEffect(() => {
    if (supportsFieldSizing.current === null && typeof CSS !== 'undefined') {
      supportsFieldSizing.current = CSS.supports?.('field-sizing', 'content') ?? false;
    }
    const el = textareaRef.current;
    if (!el || supportsFieldSizing.current) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(440, Math.max(150, el.scrollHeight))}px`;
  }, [value, textareaRef]);

  const charCount = value.length;
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
  return (
    <section
      id="input-panel"
      aria-labelledby="paste-request-heading"
      className="glass-panel p-5 sm:p-6 flex flex-col gap-5 xl:sticky xl:top-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            id="paste-request-heading"
            className="text-lg font-semibold tracking-tight text-[var(--text-primary)]"
          >
            Paste request
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Drop in an email, Slack message, or DM from your client.
          </p>
        </div>

        {value.trim().length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
            title="Clear input"
          >
            <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
            Clear
          </button>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="request-input" className="sr-only">
          Client project request
        </label>
        <textarea
          ref={textareaRef}
          id="request-input"
          data-tour="input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onPaste={(event) => {
            if (isInternalClipboardPaste(event.clipboardData)) {
              event.preventDefault();
              onBlockInternalPaste();
            }
          }}
          placeholder={
            'Paste a client request here...'
          }
          className="auto-textarea select-text w-full rounded-2xl p-4 text-base leading-relaxed border transition-colors focus:border-[var(--accent-start)]"
          style={{
            background: 'var(--bg-glass-strong)',
            borderColor: 'var(--border-glass)',
            color: 'var(--text-primary)',
          }}
        />
        <div className="flex items-center justify-between text-xs text-[var(--text-muted)] px-1">
          <span>
            {charCount.toLocaleString()} {charCount === 1 ? 'char' : 'chars'} · {wordCount}{' '}
            {wordCount === 1 ? 'word' : 'words'}
          </span>
          <span>Brief analysis runs locally · never invents scope</span>
        </div>
      </div>

      <div data-tour="generate-actions" className="space-y-4">
        {!value.trim() && (
          <p className="text-sm text-[var(--text-secondary)]" role="note">
            Start with a client request, or try a sample.
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onTryExample(DEFAULT_REQUEST_SAMPLE)}
            className="btn-accent inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold cursor-pointer"
          >
            Try an example
          </button>
          <div className="flex flex-wrap gap-2" aria-label="Example requests">
            {REQUEST_SAMPLES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => onChange(sample.text)}
                className="rounded-full border px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                style={{ borderColor: 'var(--border-glass)' }}
                aria-label={`Use ${sample.label} sample`}
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t"
          style={{ borderColor: 'var(--border-glass)' }}
        >
          <label className="app-ui inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={liveMode}
              onChange={(e) => onToggleLiveMode(e.target.checked)}
              className="sr-only peer"
            />
            <span
              aria-hidden="true"
              className="w-9 h-5 rounded-full relative transition-colors border peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--accent-start)]"
              style={{
                background: liveMode ? 'var(--accent-start)' : 'var(--bg-subtle)',
                borderColor: liveMode ? 'var(--accent-start)' : 'var(--border-glass)',
              }}
            >
              <span
                className="absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-full bg-white shadow transition-transform"
                style={{
                  transform: liveMode ? 'translateX(16px)' : 'translateX(0)',
                }}
              />
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
              <Zap className="w-3.5 h-3.5" style={{ color: liveMode ? 'var(--accent-fg)' : 'var(--text-muted)' }} aria-hidden="true" />
              Live mode
            </span>
          </label>

          <button
            type="button"
            onClick={onGenerate}
            disabled={!value.trim()}
            data-tour="generate"
            className="btn-accent inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold cursor-pointer"
          >
            <span>Generate brief</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
