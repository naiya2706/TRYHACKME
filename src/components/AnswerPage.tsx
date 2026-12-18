import { useEffect, useMemo, useState } from 'react';
import { copyToClipboard } from '../lib/exporters';
import { formatReplyAnswers } from '../lib/replyFormat';
import { decodeSharePayload, MAX_SHARE_LENGTH, type SharePayload } from '../lib/shareLinks';

function payloadFromHash(): { payload: SharePayload | null; error: string | null } {
  const hash = window.location.hash;
  const match = /^#\/answer\?d=(.+)$/.exec(hash);
  if (!match) return { payload: null, error: 'This answer link is malformed.' };
  if (match[1].length > MAX_SHARE_LENGTH) {
    return { payload: null, error: 'This answer link is too long to open safely.' };
  }
  try {
    return { payload: decodeSharePayload(match[1]), error: null };
  } catch (error) {
    return {
      payload: null,
      error: error instanceof Error ? error.message : 'This answer link could not be opened.',
    };
  }
}

export function AnswerPage() {
  const initial = useMemo(payloadFromHash, []);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.title = initial.payload
      ? `Answer questions — ${initial.payload.title}`
      : 'Answer link unavailable';
  }, [initial.payload]);

  if (!initial.payload) {
    return (
      <main id="main-content" tabIndex={-1} className="app-shell min-h-dvh flex items-center justify-center px-4">
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <section className="glass-panel max-w-lg w-full p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Answer link unavailable</h1>
          <p className="text-sm text-[var(--text-secondary)]">{initial.error}</p>
          <button
            type="button"
            onClick={() => {
              window.location.hash = '';
              window.location.reload();
            }}
            className="btn-accent rounded-full px-4 py-2 text-sm font-semibold"
          >
            Back to BriefReady
          </button>
        </section>
      </main>
    );
  }

  const payload = initial.payload;
  const answered = payload.questions.filter((question) => answers[question.id]?.trim()).length;
  const progress = payload.questions.length
    ? Math.round((answered / payload.questions.length) * 100)
    : 100;

  const copyAnswers = async () => {
    const reply = formatReplyAnswers(payload.questions, answers);
    const ok = await copyToClipboard(reply);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <main id="main-content" tabIndex={-1} className="app-shell min-h-dvh px-4 py-6 sm:px-6">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <div className="mx-auto max-w-3xl space-y-5">
        <header className="glass-panel p-5">
          <p className="text-xs font-semibold text-[var(--accent-fg)]">BriefReady client reply</p>
          <h1 className="mt-1 responsive-heading font-bold text-[var(--text-primary)]">
            {payload.title}
          </h1>
          <div className="mt-4">
            <div className="flex justify-between text-xs text-[var(--text-secondary)]">
              <span>Answer progress</span>
              <span>{answered}/{payload.questions.length}</span>
            </div>
            <div className="mt-2 h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${progress}%`, background: 'var(--accent-start)' }}
              />
            </div>
          </div>
        </header>

        <section className="glass-panel p-5 space-y-4">
          {payload.questions.map((question, index) => (
            <label key={question.id} className="block rounded-xl border p-4 space-y-2">
              <span className="flex items-start gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <span className="shrink-0">{index + 1}.</span>
                <span>{question.text}</span>
              </span>
              <textarea
                value={answers[question.id] ?? ''}
                onChange={(event) =>
                  setAnswers((current) => ({
                    ...current,
                    [question.id]: event.target.value,
                  }))
                }
                placeholder="Type your answer..."
                className="auto-textarea select-text w-full rounded-xl p-3 text-base border"
                style={{
                  background: 'var(--bg-base)',
                  borderColor: 'var(--border-glass)',
                  color: 'var(--text-primary)',
                  minHeight: '88px',
                }}
              />
            </label>
          ))}

          {payload.questions.length === 0 && (
            <p className="text-sm text-[var(--text-secondary)]">There are no questions to answer.</p>
          )}

          <button
            type="button"
            onClick={copyAnswers}
            className="btn-accent rounded-full px-4 py-2.5 text-sm font-semibold"
          >
            {copied ? 'Answers copied ✓' : 'Copy my answers'}
          </button>
        </section>
      </div>
    </main>
  );
}
