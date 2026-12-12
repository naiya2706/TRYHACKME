import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CLIENT_REPLY_SEPARATOR } from '../engine/types';
import type { Item, Span, UnclearItem } from '../engine/types';

export type QuoteHighlight = {
  itemId: string;
  kind: 'confirmed' | 'unclear';
  start: number;
  end: number;
  title: string;
  explanation: string;
  question?: string;
};

type QuoteHighlighterProps = {
  original: string;
  confirmed: Item[];
  unclear: UnclearItem[];
  replySpans: Span[];
  activeItemId: string | null;
  onHoverItem: (id: string | null) => void;
  onSelectItem: (id: string) => void;
};

export function QuoteHighlighter({
  original,
  confirmed,
  unclear,
  replySpans,
  activeItemId,
  onHoverItem,
  onSelectItem,
}: QuoteHighlighterProps) {
  const [popoverState, setPopoverState] = useState<{
    highlight: QuoteHighlight;
    top: number;
    left: number;
  } | null>(null);

  const popoverRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const pointerTypeRef = useRef<string | null>(null);
  const popoverId = useId();

  const spans = useMemo(() => {
    const raw: QuoteHighlight[] = [];

    for (const item of confirmed) {
      if (!item.quote) continue;
      if (item.quote.start < 0 || item.quote.end > original.length) continue;
      if (original.slice(item.quote.start, item.quote.end) !== item.quote.text) continue;

      raw.push({
        itemId: item.id,
        kind: 'confirmed',
        start: item.quote.start,
        end: item.quote.end,
        title: item.text,
        explanation: 'Explicitly stated in the original request.',
      });
    }

    for (const item of unclear) {
      if (!item.quote) continue;
      if (item.quote.start < 0 || item.quote.end > original.length) continue;
      if (original.slice(item.quote.start, item.quote.end) !== item.quote.text) continue;

      raw.push({
        itemId: item.id,
        kind: 'unclear',
        start: item.quote.start,
        end: item.quote.end,
        title: `Unclear wording: "${item.term}"`,
        explanation: item.why,
        question: item.question,
      });
    }

    raw.sort((a, b) => a.start - b.start || b.end - a.end);

    const nonOverlapping: QuoteHighlight[] = [];
    let lastEnd = 0;
    for (const h of raw) {
      if (h.start < lastEnd) continue;
      nonOverlapping.push(h);
      lastEnd = h.end;
    }
    return nonOverlapping;
  }, [original, confirmed, unclear]);

  const keepPopoverOpen = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const showPopoverForElement = useCallback(
    (el: HTMLElement, highlight: QuoteHighlight) => {
      keepPopoverOpen();
      const rect = el.getBoundingClientRect();
      const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
      const width = Math.min(320, viewportWidth - 16);
      const left = Math.max(8, Math.min(viewportWidth - width - 8, rect.left));
      const height = popoverRef.current?.offsetHeight || 240;
      const top = Math.max(8, Math.min(window.innerHeight - height - 8, rect.bottom + 8));
      setPopoverState({ highlight, top, left });
      onHoverItem(highlight.itemId);
    },
    [keepPopoverOpen, onHoverItem]
  );

  const hidePopover = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setPopoverState(null);
    onHoverItem(null);
  }, [onHoverItem]);

  const schedulePopoverClose = useCallback(() => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(hidePopover, 180);
  }, [hidePopover]);

  const supportsPopover =
    typeof HTMLElement !== 'undefined' &&
    typeof HTMLElement.prototype.showPopover === 'function';

  useEffect(() => {
    const el = popoverRef.current as (HTMLDivElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    }) | null;
    if (!el || !supportsPopover) return;

    try {
      if (popoverState) {
        if (!el.matches(':popover-open')) {
          el.showPopover();
        }
      } else if (el.matches(':popover-open')) {
        el.hidePopover();
      }
      el.style.removeProperty('display');
    } catch {
      el.style.display = popoverState ? 'block' : 'none';
    }
  }, [popoverState, supportsPopover]);

  useEffect(() => {
    if (!popoverState || !popoverRef.current) return;
    const height = popoverRef.current.offsetHeight;
    const top = Math.max(8, Math.min(window.innerHeight - height - 8, popoverState.top));
    if (top !== popoverState.top) {
      setPopoverState((current) => current && { ...current, top });
    }
  }, [popoverState?.highlight.itemId]);

  const segments = useMemo(() => {
    const nodes: Array<
      | { type: 'text'; key: string; text: string }
      | { type: 'mark'; key: string; text: string; highlight: QuoteHighlight }
      | { type: 'reply'; key: string }
    > = [];
    const events = [
      ...spans.map((highlight) => ({
        type: 'mark' as const,
        start: highlight.start,
        end: highlight.end,
        highlight,
      })),
      ...replySpans.map((reply, index) => ({
        type: 'reply' as const,
        start: Math.max(0, reply.start - CLIENT_REPLY_SEPARATOR.length),
        end: reply.start,
        index,
      })),
    ].sort((a, b) => a.start - b.start || (a.type === 'reply' ? -1 : 1));
    let cursor = 0;

    for (const event of events) {
      if (event.start < cursor) continue;
      if (event.start > cursor) {
        nodes.push({
          type: 'text',
          key: `txt-${cursor}`,
          text: original.slice(cursor, event.start),
        });
      }
      if (event.type === 'reply') {
        nodes.push({ type: 'reply', key: `reply-${event.index}` });
      } else {
        nodes.push({
          type: 'mark',
          key: `mark-${event.highlight.itemId}-${event.start}`,
          text: original.slice(event.start, event.end),
          highlight: event.highlight,
        });
      }
      cursor = event.end;
    }

    if (cursor < original.length) {
      nodes.push({
        type: 'text',
        key: `txt-${cursor}`,
        text: original.slice(cursor),
      });
    }

    return nodes;
  }, [original, replySpans, spans]);

  return (
    <div className="space-y-3">
      <blockquote
        className="select-text rounded-2xl p-4 text-[15px] leading-relaxed border whitespace-pre-wrap break-words"
        style={{
          background: 'var(--bg-subtle)',
          borderColor: 'var(--border-glass)',
          color: 'var(--text-primary)',
        }}
      >
        {segments.map((seg) => {
          if (seg.type === 'reply') {
            return (
              <span
                key={seg.key}
                className="app-ui mx-1 inline-flex rounded-full px-2 py-0.5 align-middle text-xs font-semibold"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-fg)' }}
              >
                Client reply
              </span>
            );
          }
          if (seg.type === 'text') {
            return <span key={seg.key}>{seg.text}</span>;
          }

          const { highlight } = seg;
          const isActive = activeItemId === highlight.itemId;
          const kindClass =
            highlight.kind === 'confirmed'
              ? 'quote-mark-confirmed'
              : 'quote-mark-unclear';

          return (
            <button
              key={seg.key}
              type="button"
              data-highlight-id={highlight.itemId}
              aria-describedby={popoverId}
              aria-label={`${highlight.kind === 'confirmed' ? 'Confirmed requirement' : 'Unclear wording'}: ${seg.text}. ${highlight.title}. Activate again to jump to item.`}
              onPointerDown={(e) => {
                pointerTypeRef.current = e.pointerType;
              }}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') {
                  keepPopoverOpen();
                  showPopoverForElement(e.currentTarget, highlight);
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'touch') schedulePopoverClose();
              }}
              onFocus={(e) => showPopoverForElement(e.currentTarget, highlight)}
              onBlur={(e) => {
                if (!popoverRef.current?.contains(e.relatedTarget as Node | null)) {
                  schedulePopoverClose();
                }
              }}
              onClick={(e) => {
                if (pointerTypeRef.current === 'touch') {
                  pointerTypeRef.current = null;
                  if (popoverState?.highlight.itemId === highlight.itemId) {
                    hidePopover();
                    onSelectItem(highlight.itemId);
                  } else {
                    showPopoverForElement(e.currentTarget, highlight);
                  }
                  return;
                }
                pointerTypeRef.current = null;
                onSelectItem(highlight.itemId);
              }}
              className={`quote-mark select-text ${kindClass} ${isActive ? 'quote-mark-active' : ''}`}
            >
              {seg.text}
            </button>
          );
        })}
      </blockquote>

      <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--green-fg)' }} aria-hidden="true" />
          <span className="quote-mark-confirmed px-1 rounded text-[var(--text-primary)]">
            Solid underline
          </span>
          <span>= confirmed quote</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5" style={{ color: 'var(--amber-fg)' }} aria-hidden="true" />
          <span className="quote-mark-unclear px-1 rounded text-[var(--text-primary)]">
            Wavy underline
          </span>
          <span>= unclear wording</span>
        </span>
        <span className="ml-auto hidden sm:inline">Click any highlight to jump to item</span>
      </div>

      <div
        ref={popoverRef}
        id={popoverId}
        popover="manual"
        role="dialog"
        aria-label="Quote details"
        aria-hidden={!popoverState}
        className="native-popover quote-popover fixed z-50 w-80 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-1rem)] overflow-y-auto p-3.5 text-xs"
        onPointerEnter={keepPopoverOpen}
        onPointerLeave={schedulePopoverClose}
        style={
          popoverState
            ? {
                ...(supportsPopover ? {} : { display: 'block' }),
                top: `${popoverState.top}px`,
                left: `${popoverState.left}px`,
              }
            : supportsPopover
            ? undefined
            : { display: 'none' }
        }
      >
        {popoverState && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              {popoverState.highlight.kind === 'confirmed' ? (
                <CheckCircle2
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: 'var(--green-fg)' }}
                  aria-hidden="true"
                />
              ) : (
                <AlertTriangle
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: 'var(--amber-fg)' }}
                  aria-hidden="true"
                />
              )}
              <span>{popoverState.highlight.title}</span>
            </div>
            <p className="text-[var(--text-secondary)] leading-snug">
              {popoverState.highlight.explanation}
            </p>
            {popoverState.highlight.question && (
              <p
                className="pt-1 border-t text-[var(--text-primary)] font-medium leading-snug"
                style={{ borderColor: 'var(--border-glass)' }}
              >
                Ask: {popoverState.highlight.question}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                const itemId = popoverState.highlight.itemId;
                hidePopover();
                onSelectItem(itemId);
              }}
              className="mt-1 rounded-lg px-2.5 py-1.5 font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-soft)]"
            >
              Go to item
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
