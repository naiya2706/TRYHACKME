import { MessageCircle, Send, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { matchBriefSaathiQuestion } from '../assistant/matcher';

type ChatMessage = {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  offline?: boolean;
};

type ApiReply = {
  answer?: unknown;
  upstreamStatus?: unknown;
  failureCode?: unknown;
};

class ChatApiError extends Error {
  constructor(
    readonly status: number,
    readonly kind: 'http' | 'invalid-content',
    readonly upstreamStatus?: number,
    readonly failureCode?: string
  ) {
    super(`Brief Saathi API returned ${kind === 'http' ? `HTTP ${status}` : 'an invalid response'}.`);
  }
}

const GREETING: ChatMessage = {
  id: 0,
  role: 'assistant',
  text: 'Namaste! Main Brief Saathi hoon. Ask me anything about BriefReady.',
};

const SUGGESTIONS = [
  'What does Confirmed mean?',
  'How do I merge a client reply?',
  'How does the answer link work?',
  'How is my brief kept private?',
];

const MAX_MESSAGE_LENGTH = 300;

function getOfflineNotice(error: unknown): string {
  if (error instanceof ChatApiError) {
    if (error.kind === 'invalid-content') {
      return 'The chat route did not return API data. For local Vite, run `npx vercel dev`; on Vercel, check the function deployment.';
    }

    if (error.status === 503) {
      return 'Gemini is not configured for this deployment. Set GEMINI_API_KEY for its active Vercel environment and redeploy.';
    }
    if (error.status === 500) {
      return 'The Vercel chat function failed (HTTP 500). Check its Function Logs; this is a server startup error, not a missing-key response.';
    }
    if (error.status === 502) {
      if (error.upstreamStatus === 401 || error.upstreamStatus === 403) {
        return `Gemini rejected access (provider HTTP ${error.upstreamStatus}). Check that the Vercel API key is valid and Gemini API access is enabled.`;
      }
      if (error.upstreamStatus === 404) {
        return 'Gemini could not find the configured model. Check the GEMINI_MODEL setting and model access.';
      }
      if (error.upstreamStatus === 429) {
        return 'Gemini is rate-limiting requests or the project quota is exhausted. Check the Gemini quota and retry later.';
      }
      if (error.failureCode) {
        return `Gemini connection failed (${error.failureCode}). Check Vercel Function Logs and outbound connectivity.`;
      }
      return 'Gemini could not provide a reply (HTTP 502). Check the Vercel Function Logs and model/key access.';
    }
    if (error.status === 504) {
      return 'Gemini took too long to respond (HTTP 504). Please try again.';
    }
    return `Live chat returned HTTP ${error.status}. Answering from the local help guide.`;
  }

  if (error instanceof DOMException && error.name === 'AbortError') {
    return 'The live chat request timed out. Answering from the local help guide.';
  }
  if (error instanceof SyntaxError) {
    return 'The live chat response was not valid JSON. Answering from the local help guide.';
  }
  return 'Could not reach the chat API. Local Vite does not run Vercel functions; use `npx vercel dev`. Answering from the local help guide.';
}

export function BriefSaathi() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);
  const nextId = useRef(1);
  const requestId = useRef(0);
  const pendingRequest = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({
      top: transcriptRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, pending]);

  useEffect(
    () => () => {
      requestId.current += 1;
      controller.current?.abort();
    },
    []
  );

  const clearChat = () => {
    requestId.current += 1;
    controller.current?.abort();
    controller.current = null;
    pendingRequest.current = false;
    setPending(false);
    setOfflineNotice(null);
    setDraft('');
    setMessages([GREETING]);
  };

  const sendMessage = async (value: string) => {
    const message = value.trim();
    if (!message || pending || pendingRequest.current || message.length > MAX_MESSAGE_LENGTH) return;

    pendingRequest.current = true;
    const currentRequestId = ++requestId.current;
    const chatHistory = messages
      .slice(1)
      .slice(-12)
      .map(({ role, text }) => ({ role, text }));
    setMessages((current) => [
      ...current,
      { id: nextId.current++, role: 'user', text: message },
    ]);
    setDraft('');
    setPending(true);
    setOfflineNotice(null);

    const abortController = new AbortController();
    controller.current = abortController;
    const timeout = window.setTimeout(() => abortController.abort(), 11_000);

    try {
      const response = await fetch('/api/saathi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history: chatHistory }),
        signal: abortController.signal,
      });
      if (!response.ok) {
        const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
        const result: ApiReply = contentType.includes('application/json')
          ? await response.json() as ApiReply
          : {};
        const failureCode = typeof result.failureCode === 'string' &&
          /^[A-Za-z0-9_]{1,48}$/.test(result.failureCode)
          ? result.failureCode
          : undefined;
        throw new ChatApiError(
          response.status,
          'http',
          typeof result.upstreamStatus === 'number' ? result.upstreamStatus : undefined,
          failureCode
        );
      }
      if (!response.headers.get('content-type')?.toLowerCase().includes('application/json')) {
        throw new ChatApiError(response.status, 'invalid-content');
      }
      const result = await response.json() as ApiReply;
      const answer = result.answer;
      if (typeof answer !== 'string' || !answer.trim()) {
        throw new Error('Brief Saathi returned an invalid answer.');
      }
      if (requestId.current !== currentRequestId) return;
      setMessages((current) => [
        ...current,
        { id: nextId.current++, role: 'assistant', text: answer.trim() },
      ]);
    } catch (error) {
      if (requestId.current !== currentRequestId) return;
      setOfflineNotice(getOfflineNotice(error));
      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: 'assistant',
          text: matchBriefSaathiQuestion(message),
          offline: true,
        },
      ]);
    } finally {
      window.clearTimeout(timeout);
      if (requestId.current === currentRequestId) {
        controller.current = null;
        pendingRequest.current = false;
        setPending(false);
      }
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(draft);
  };

  return (
    <>
      {open && (
        <section
          className="saathi-panel"
          role="dialog"
          aria-label="Brief Saathi chat helper"
          aria-modal="false"
        >
          <header className="saathi-header">
            <div className="min-w-0">
              <p className="saathi-eyebrow">BriefReady help</p>
              <h2>Brief Saathi</h2>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="saathi-icon-button"
                aria-label="Clear chat"
                title="Clear chat"
                onClick={clearChat}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="saathi-icon-button"
                aria-label="Close Brief Saathi"
                onClick={() => setOpen(false)}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="saathi-transcript" ref={transcriptRef} aria-live="polite">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`saathi-message saathi-message--${message.role}`}
              >
                {message.offline && <span className="saathi-offline-badge">Offline helper</span>}
                <p>{message.text}</p>
              </div>
            ))}

            {messages.length === 1 && !pending && (
              <div className="saathi-suggestions" aria-label="Suggested questions">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={pending}
                    onClick={() => void sendMessage(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            {pending && (
              <p className="saathi-loading" role="status">
                <span aria-hidden="true" className="saathi-loading-dot" />
                Brief Saathi is thinking…
              </p>
            )}

            {offlineNotice && <p className="saathi-error" role="alert">{offlineNotice}</p>}
          </div>

          <form className="saathi-form" onSubmit={handleSubmit}>
            <label htmlFor="saathi-message" className="sr-only">
              Ask Brief Saathi a question
            </label>
            <textarea
              ref={inputRef}
              id="saathi-message"
              maxLength={MAX_MESSAGE_LENGTH}
              rows={2}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask about using BriefReady…"
              className="saathi-input"
              disabled={pending}
            />
            <div className="saathi-form-actions">
              <span>{draft.length}/{MAX_MESSAGE_LENGTH}</span>
              <button
                type="submit"
                aria-label="Send message"
                disabled={pending || !draft.trim()}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>

          <footer className="saathi-footer">
            Brief Saathi uses Google Gemini for chat only. Your brief and request text are never sent.
          </footer>
        </section>
      )}

      <button
        type="button"
        className="saathi-launcher"
        data-tour="saathi"
        aria-label="Brief Saathi"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {open ? <X className="h-5 w-5" aria-hidden="true" /> : <MessageCircle className="h-5 w-5" aria-hidden="true" />}
        <span>Brief Saathi</span>
      </button>
    </>
  );
}
