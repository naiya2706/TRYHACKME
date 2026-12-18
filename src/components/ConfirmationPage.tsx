import { useEffect, useMemo, useState } from 'react';
import { copyToClipboard } from '../lib/exporters';
import {
  formatClientConfirmation,
  type ClientConfirmationResponse,
} from '../lib/replyFormat';
import {
  decodeConfirmationPayload,
  MAX_SHARE_LENGTH,
  type ConfirmationSharePayload,
} from '../lib/shareLinks';

type ConfirmationResult = {
  payload: ConfirmationSharePayload | null;
  error: string | null;
};

function confirmationFromHash(): ConfirmationResult {
  const match = /^#\/confirm\?d=(.+)$/.exec(window.location.hash);
  if (!match) return { payload: null, error: 'This confirmation link is malformed.' };
  if (match[1].length > MAX_SHARE_LENGTH) {
    return { payload: null, error: 'This confirmation link is too long to open safely.' };
  }
  try {
    return { payload: decodeConfirmationPayload(match[1]), error: null };
  } catch (error) {
    return {
      payload: null,
      error: error instanceof Error ? error.message : 'This confirmation link could not be opened.',
    };
  }
}

export function ConfirmationPage() {
  const initial = useMemo(confirmationFromHash, []);
  const [responses, setResponses] = useState<
    Record<string, { decision?: 'agree' | 'disagree'; note: string }>
  >({});
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.title = initial.payload
      ? `Confirm brief — ${initial.payload.title}`
      : 'Confirmation link unavailable';
  }, [initial.payload]);

  const returnToBriefReady = () => {
    window.location.hash = '';
    window.location.reload();
  };

  if (!initial.payload) {
    return (
      <main id="main-content" tabIndex={-1} className="app-shell min-h-dvh flex items-center justify-center px-4">
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <section className="glass-panel max-w-lg w-full p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Confirmation link unavailable</h1>
          <p className="text-sm text-[var(--text-secondary)]">{initial.error}</p>
          <button
            type="button"
            onClick={returnToBriefReady}
            className="btn-accent rounded-full px-4 py-2 text-sm font-semibold"
          >
            Back to BriefReady
          </button>
        </section>
      </main>
    );
  }

  const payload = initial.payload;
  const allDecided = payload.items.every((item) => responses[item.id]?.decision);

  const copyConfirmation = async () => {
    const result: ClientConfirmationResponse[] = payload.items.map((item) => {
      const response = responses[item.id];
      if (!response?.decision) throw new Error('Choose Agree or Disagree for every item.');
      return {
        id: item.id,
        decision: response.decision,
        note: response.note.trim(),
      };
    });
    const ok = await copyToClipboard(formatClientConfirmation(result));
    if (ok) {
      setCopied(true);
      setMessage('Your confirmation has been copied. Paste it into BriefReady to merge.');
      window.setTimeout(() => setCopied(false), 1600);
    } else {
      setMessage('Clipboard access was blocked. Please allow clipboard access and try again.');
    }
  };

  return (
    <main id="main-content" tabIndex={-1} className="app-shell min-h-dvh px-4 py-6 sm:px-6">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <div className="mx-auto max-w-3xl space-y-5">
        <header className="glass-panel p-5">
          <p className="text-xs font-semibold text-[var(--accent-fg)]">BriefReady client confirmation</p>
          <h1 className="mt-1 responsive-heading font-bold text-[var(--text-primary)]">
            {payload.title}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Review each confirmed item. This page does not include the original request.
          </p>
        </header>

        <section aria-label="Confirmed brief items" className="glass-panel p-5 space-y-4">
          {payload.items.map((item, index) => {
            const response = responses[item.id] ?? { note: '' };
            const decisionName = `confirmation-${index}`;
            return (
              <fieldset key={item.id} className="rounded-xl border p-4 space-y-3" style={{ borderColor: 'var(--border-glass)' }}>
                <legend className="px-1 text-sm font-semibold text-[var(--text-primary)]">
                  {index + 1}. {item.text}
                </legend>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {(['agree', 'disagree'] as const).map((decision) => (
                    <label key={decision} className="inline-flex items-center gap-2 text-sm text-[var(--text-primary)]">
                      <input
                        type="radio"
                        name={decisionName}
                        value={decision}
                        checked={response.decision === decision}
                        onChange={() =>
                          setResponses((current) => ({
                            ...current,
                            [item.id]: { ...response, decision },
                          }))
                        }
                      />
                      {decision === 'agree' ? 'Agree' : 'Disagree'}
                    </label>
                  ))}
                </div>
                <label htmlFor={`confirmation-note-${index}`} className="block text-xs font-medium text-[var(--text-secondary)]">
                  Optional note
                </label>
                <textarea
                  id={`confirmation-note-${index}`}
                  value={response.note}
                  maxLength={2_000}
                  onChange={(event) =>
                    setResponses((current) => ({
                      ...current,
                      [item.id]: { ...response, note: event.target.value },
                    }))
                  }
                  placeholder="Add context for your answer..."
                  className="auto-textarea select-text w-full rounded-xl p-3 text-sm border"
                  style={{
                    background: 'var(--bg-base)',
                    borderColor: 'var(--border-glass)',
                    color: 'var(--text-primary)',
                    minHeight: '72px',
                  }}
                />
              </fieldset>
            );
          })}

          <button
            type="button"
            onClick={() => void copyConfirmation()}
            disabled={!allDecided}
            className="btn-accent rounded-full px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? 'Confirmation copied ✓' : 'Copy my confirmation'}
          </button>
          <p className="text-xs text-[var(--text-secondary)]" aria-live="polite">{message}</p>
        </section>
      </div>
    </main>
  );
}
