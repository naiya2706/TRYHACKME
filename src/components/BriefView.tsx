import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CheckSquare,
  FileCheck2,
  GripVertical,
  HelpCircle,
  MessageSquareQuote,
  NotebookPen,
  Quote,
  ShieldAlert,
  Square,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CATEGORY_MAP } from '../engine/categories';
import type { BriefRecord, SectionKey } from '../hooks/useBriefStore';
import type { ConflictStatus } from '../engine/types';
import { CopyMenu } from './CopyMenu';
import { EditableItem, type MoveOption } from './EditableItem';
import { QuoteHighlighter } from './QuoteHighlighter';
import { ScoreRing } from './ScoreRing';
import { Section } from './Section';

type BriefViewProps = {
  brief: BriefRecord | null;
  onUpdateTitle: (title: string) => void;
  onUpdateNotes: (notes: string) => void;
  onMergeReply: (reply: string) => boolean;
  onRestore: (brief: BriefRecord) => void;
  onResolveConflict: (
    id: string,
    resolution: Exclude<ConflictStatus, 'conflicting'>
  ) => void;
  onResolveClientConfirmation: (
    id: string,
    resolution: 'keep' | 'remove' | 'to-be-confirmed'
  ) => void;
  onEditConfirmed: (id: string, text: string) => void;
  onEditUnclear: (id: string, text: string) => void;
  onEditMissing: (id: string, text: string) => void;
  onEditDeliverable: (id: string, text: string) => void;
  onToggleDeliverable: (id: string) => void;
  onEditQuestion: (id: string, text: string) => void;
  onReorderQuestion: (fromIndex: number, toIndex: number) => void;
  onAddItem: (section: SectionKey, text: string) => void;
  onDeleteItem: (section: SectionKey, id: string, label: string) => void;
  onMoveItem: (
    from: 'confirmed' | 'unclear' | 'missing',
    to: 'confirmed' | 'unclear' | 'missing',
    id: string
  ) => void;
  onToast: (message: string) => void;
};

const PRIORITY_BADGES = {
  critical: {
    label: 'Critical',
    fg: 'var(--rose-fg)',
    bg: 'var(--rose-bg)',
    border: 'var(--rose-border)',
  },
  important: {
    label: 'Important',
    fg: 'var(--amber-fg)',
    bg: 'var(--amber-bg)',
    border: 'var(--amber-border)',
  },
  nice: {
    label: 'Nice to have',
    fg: 'var(--text-secondary)',
    bg: 'var(--bg-subtle)',
    border: 'var(--border-glass)',
  },
  clarify: {
    label: 'Clarify',
    fg: 'var(--amber-fg)',
    bg: 'var(--amber-bg)',
    border: 'var(--amber-border)',
  },
} as const;

export function BriefView({
  brief,
  onUpdateTitle,
  onUpdateNotes,
  onMergeReply,
  onRestore,
  onResolveConflict,
  onResolveClientConfirmation,
  onEditConfirmed,
  onEditUnclear,
  onEditMissing,
  onEditDeliverable,
  onToggleDeliverable,
  onEditQuestion,
  onReorderQuestion,
  onAddItem,
  onDeleteItem,
  onMoveItem,
  onToast,
}: BriefViewProps) {
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [flashingItemId, setFlashingItemId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(brief?.title ?? '');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  useEffect(() => {
    setTitleDraft(brief?.title ?? '');
    setEditingTitle(false);
  }, [brief?.id, brief?.title]);

  const handleSelectHighlight = useCallback((itemId: string) => {
    const target = document.querySelector(`[data-item-id="${CSS.escape(itemId)}"]`);
    if (target instanceof HTMLElement) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setFlashingItemId(itemId);
      window.setTimeout(() => {
        setFlashingItemId((prev) => (prev === itemId ? null : prev));
      }, 1200);
    }
  }, []);

  if (!brief) {
    return (
      <section
        aria-label="Draft brief onboarding"
        className="glass-panel brief-pane brief-view-transition p-6 sm:p-8 flex flex-col justify-center gap-6 min-h-[420px]"
      >
        <div className="space-y-2 max-w-lg">
          <span
            className="app-ui inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent-fg)' }}
          >
            Draft Brief Workspace
          </span>
          <h2 className="responsive-heading font-bold tracking-tight text-[var(--text-primary)]">
            Turn messy messages into scope you can quote with confidence
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Paste a client request on the left to sort its stated details into three clear buckets:
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div
            className="rounded-2xl p-4 border space-y-1.5"
            style={{ background: 'var(--green-bg)', borderColor: 'var(--green-border)' }}
          >
            <div className="flex items-center gap-2 font-semibold text-sm" style={{ color: 'var(--green-fg)' }}>
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              Confirmed
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Only requirements explicitly stated—every single one backed by an exact quote.
            </p>
          </div>

          <div
            className="rounded-2xl p-4 border space-y-1.5"
            style={{ background: 'var(--amber-bg)', borderColor: 'var(--amber-border)' }}
          >
            <div className="flex items-center gap-2 font-semibold text-sm" style={{ color: 'var(--amber-fg)' }}>
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              Unclear wording
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Subjective words like “modern”, “quickly”, or “basic” paired with clarifying questions.
            </p>
          </div>

          <div
            className="rounded-2xl p-4 border space-y-1.5"
            style={{ background: 'var(--rose-bg)', borderColor: 'var(--rose-border)' }}
          >
            <div className="flex items-center gap-2 font-semibold text-sm" style={{ color: 'var(--rose-fg)' }}>
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              Missing decisions
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Unmentioned essentials like budget, deadline, content ownership, and acceptance criteria.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== brief.title) {
      onUpdateTitle(trimmed);
    } else {
      setTitleDraft(brief.title);
    }
    setEditingTitle(false);
  };

  const confirmedMoveOptions: MoveOption[] = [
    { target: 'unclear', label: 'Move to Unclear wording' },
    { target: 'missing', label: 'Move to Missing decisions' },
  ];

  const unclearMoveOptions: MoveOption[] = [
    { target: 'confirmed', label: 'Mark as Confirmed' },
    { target: 'missing', label: 'Move to Missing decisions' },
  ];

  const missingMoveOptions: MoveOption[] = [
    { target: 'unclear', label: 'Move to Unclear wording' },
  ];
  const latestReplyChange = [...(brief.changeLog ?? [])]
    .reverse()
    .find((entry) => entry.action === 'reply merged');
  const confirmationConflicts = brief.confirmed.filter(
    (item) =>
      item.clientConfirmationStatus === 'conflicting' ||
      item.clientConfirmationStatus === 'to-be-confirmed'
  );
  const answeredQuestionCount = brief.questions.filter(
    (question) => question.status === 'answered'
  ).length;
  const conflictingQuestionCount = brief.questions.filter(
    (question) => question.status === 'conflicting'
  ).length;
  const openQuestionCount = brief.questions.filter(
    (question) => question.status === 'open'
  ).length;

  const handleAddItem = (section: SectionKey, text: string) => {
    if (section === 'confirmed' && !brief.original.includes(text)) {
      onToast('Confirmed requirements need an exact quote from the original request.');
      return;
    }
    if (section === 'unclear' && !brief.original.includes(text)) {
      onToast('Unclear wording needs an exact quote from the original request.');
      return;
    }
    onAddItem(section, text);
  };

  return (
    <div
      aria-live="polite"
      className="glass-panel brief-pane brief-view-transition p-5 sm:p-6 space-y-5"
    >
      <header
        className="bento-meta-row pb-5 border-b space-y-4 sm:space-y-0"
        style={{ borderColor: 'var(--border-glass)' }}
      >
        <div className="flex items-start gap-4 min-w-0">
          <div data-tour="score">
            <ScoreRing score={brief.completeness} />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            {editingTitle ? (
              <input
                type="text"
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitTitle();
                  } else if (e.key === 'Escape') {
                    setTitleDraft(brief.title);
                    setEditingTitle(false);
                  }
                }}
                aria-label="Project title"
                className="select-text w-full rounded-xl px-2.5 py-1 text-lg font-bold border"
                style={{
                  background: 'var(--bg-base)',
                  borderColor: 'var(--accent-start)',
                  color: 'var(--text-primary)',
                }}
              />
            ) : (
              <h2 className="min-w-0 text-xl font-bold tracking-tight text-[var(--text-primary)]">
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  title="Click to rename project brief"
                  className="select-text max-w-full whitespace-normal break-words text-left hover:underline decoration-dotted underline-offset-4 cursor-text"
                >
                  {brief.title}
                </button>
              </h2>
            )}
            <p className="text-xs text-[var(--text-muted)]">
              {brief.confirmed.length} confirmed · {brief.unclear.length} unclear ·{' '}
              {brief.missing.length} missing · {brief.questions.length} client questions
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end">
          <CopyMenu brief={brief} onCopied={onToast} onRestore={onRestore} />
        </div>
      </header>

      <Section
        id="section-original"
        title="Original request"
        tourId="original"
        tourTarget="section"
        accent="indigo"
        icon={<MessageSquareQuote className="w-4 h-4" aria-hidden="true" />}
      >
        <QuoteHighlighter
          original={brief.original}
          confirmed={brief.confirmed}
          unclear={brief.unclear}
          replySpans={brief.replySpans ?? []}
          activeItemId={activeItemId}
          onHoverItem={setActiveItemId}
          onSelectItem={handleSelectHighlight}
        />
      </Section>

      <Section
        id="section-confirmed"
        title="Confirmed requirements"
        tourId="confirmed"
        count={brief.confirmed.length}
        accent="green"
        icon={<CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
        onAdd={(text) => handleAddItem('confirmed', text)}
        addPlaceholder="Add confirmed requirement..."
        isEmpty={brief.confirmed.length === 0}
        emptyText="No requirements were explicitly confirmed in the request. Confirm details with your client before quoting."
      >
        <div className="space-y-2">
          {brief.confirmed.map((item) => (
            <EditableItem
              key={item.id}
              id={item.id}
              text={item.text}
              edited={item.edited}
              isHighlighted={activeItemId === item.id}
              isFlashing={flashingItemId === item.id}
              onHover={(hovered) => setActiveItemId(hovered ? item.id : null)}
              onSave={(newText) => onEditConfirmed(item.id, newText)}
              onDelete={() => onDeleteItem('confirmed', item.id, item.text)}
              moveOptions={confirmedMoveOptions}
              onMove={(target) => onMoveItem('confirmed', target, item.id)}
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className="app-ui rounded-md px-2 py-0.5 font-medium"
                  style={{ background: 'var(--bg-glass-strong)', color: 'var(--text-muted)' }}
                >
                  {CATEGORY_MAP[item.category]?.label ?? item.category}
                </span>

                {item.quote ? (
                  <span
                    className="select-text inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium"
                    style={{
                      background: 'var(--green-bg)',
                      color: 'var(--green-fg)',
                    }}
                  >
                    <Quote className="w-3 h-3 shrink-0" aria-hidden="true" />
                    “{item.quote.text}”
                  </span>
                ) : (
                  <span className="select-text text-[11px] italic text-[var(--text-muted)]">
                    Added / confirmed manually
                  </span>
                )}
                {item.fromClientReply && (
                  <span
                    className="app-ui rounded-full px-2 py-0.5 font-semibold"
                    style={{ background: 'var(--accent-soft)', color: 'var(--accent-fg)' }}
                  >
                    From client reply
                  </span>
                )}
                {item.clientConfirmationStatus === 'confirmed' && (
                  <span
                    className="app-ui rounded-full px-2 py-0.5 font-semibold"
                    style={{ background: 'var(--green-bg)', color: 'var(--green-fg)' }}
                  >
                    Client confirmed
                  </span>
                )}
                {item.clientConfirmationStatus === 'conflicting' && (
                  <span className="app-ui rounded-full px-2 py-0.5 font-semibold" style={{ background: 'var(--rose-bg)', color: 'var(--rose-fg)' }}>
                    Conflicting
                  </span>
                )}
                {item.clientConfirmationStatus === 'to-be-confirmed' && (
                  <span className="app-ui rounded-full px-2 py-0.5 font-semibold" style={{ background: 'var(--rose-bg)', color: 'var(--rose-fg)' }}>
                    To be confirmed
                  </span>
                )}
                {item.clientConfirmationStatus === 'kept' && (
                  <span className="app-ui rounded-full px-2 py-0.5 font-semibold" style={{ background: 'var(--amber-bg)', color: 'var(--amber-fg)' }}>
                    Client disagreed — kept
                  </span>
                )}
              </div>
              {item.clientNote &&
                item.clientConfirmationStatus !== 'conflicting' &&
                item.clientConfirmationStatus !== 'to-be-confirmed' && (
                <p className="mt-2 break-words text-xs text-[var(--text-secondary)]">
                  Client note: {item.clientNote}
                </p>
              )}
            </EditableItem>
          ))}
        </div>
      </Section>

      <Section
        id="section-unclear"
        title="Unclear wording"
        tourId="unclear"
        count={brief.unclear.length}
        accent="amber"
        icon={<AlertTriangle className="w-4 h-4" aria-hidden="true" />}
        onAdd={(text) => handleAddItem('unclear', text)}
        addPlaceholder="Add unclear phrase to clarify..."
        isEmpty={brief.unclear.length === 0}
        emptyText="No vague or subjective terms detected."
      >
        <div className="space-y-2">
          {brief.unclear.map((item) => (
            <EditableItem
              key={item.id}
              id={item.id}
              text={item.text}
              edited={item.edited}
              isHighlighted={activeItemId === item.id}
              isFlashing={flashingItemId === item.id}
              onHover={(hovered) => setActiveItemId(hovered ? item.id : null)}
              onSave={(newText) => onEditUnclear(item.id, newText)}
              onDelete={() => onDeleteItem('unclear', item.id, `"${item.term}"`)}
              moveOptions={unclearMoveOptions}
              onMove={(target) => onMoveItem('unclear', target, item.id)}
            >
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="select-text inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold border"
                    style={{
                      background: 'var(--amber-bg)',
                      borderColor: 'var(--amber-border)',
                      color: 'var(--amber-fg)',
                    }}
                  >
                    “{item.term}”
                  </span>
                  {item.language === 'hinglish' && (
                    <span
                      className="app-ui rounded-full px-2 py-0.5 font-semibold"
                      style={{ background: 'var(--accent-soft)', color: 'var(--accent-fg)' }}
                    >
                      Hinglish
                    </span>
                  )}
                  <span className="select-text text-[var(--text-secondary)]">{item.why}</span>
                </div>
                <p className="select-text text-[var(--text-primary)] font-medium">
                  Ask: {item.question}
                </p>
              </div>
            </EditableItem>
          ))}
        </div>
      </Section>

      <Section
        id="section-missing"
        title="Missing decisions"
        tourId="missing"
        count={brief.missing.length}
        accent="rose"
        icon={<AlertCircle className="w-4 h-4" aria-hidden="true" />}
        onAdd={(text) => handleAddItem('missing', text)}
        addPlaceholder="Add missing decision..."
        isEmpty={brief.missing.length === 0}
        emptyText="Great — all 12 core decision areas were addressed!"
      >
        <div className="space-y-2">
          {brief.missing.map((item) => {
            const badge = PRIORITY_BADGES[item.priority];
            return (
              <EditableItem
                key={item.id}
                id={item.id}
                text={item.text}
                edited={item.edited}
                onSave={(newText) => onEditMissing(item.id, newText)}
                onDelete={() => onDeleteItem('missing', item.id, item.text)}
                moveOptions={item.quote ? missingMoveOptions : []}
                onMove={(target) => onMoveItem('missing', target, item.id)}
              >
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="app-ui inline-flex items-center rounded-full px-2 py-0.5 font-semibold border uppercase tracking-wide text-[10px]"
                      style={{
                        background: badge.bg,
                        borderColor: badge.border,
                        color: badge.fg,
                      }}
                    >
                      {badge.label}
                    </span>
                    <span className="app-ui text-[var(--text-muted)]">
                      {CATEGORY_MAP[item.category]?.label ?? item.category}
                    </span>
                  </div>
                  <p className="select-text text-[var(--text-primary)] font-medium">
                    Ask: {item.question}
                  </p>
                </div>
              </EditableItem>
            );
          })}
        </div>
      </Section>

      <Section
        id="section-out-of-scope"
        title="Out of scope (client said no)"
        count={brief.outOfScope.length}
        accent="rose"
        icon={<ShieldAlert className="w-4 h-4" aria-hidden="true" />}
        isEmpty={brief.outOfScope.length === 0}
        emptyText="No explicitly excluded scope was detected."
      >
        <ul className="space-y-2 list-none p-0 m-0">
          {brief.outOfScope.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border p-3 text-sm"
              style={{
                background: 'var(--rose-bg)',
                borderColor: 'var(--rose-border)',
                color: 'var(--rose-fg)',
              }}
            >
              <span className="font-medium">“{item.quote.text}”</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="section-deliverables"
        title="Deliverables checklist"
        count={brief.deliverables.length}
        accent="indigo"
        icon={<FileCheck2 className="w-4 h-4" aria-hidden="true" />}
        onAdd={(text) => handleAddItem('deliverables', text)}
        addPlaceholder="Add deliverable..."
        isEmpty={brief.deliverables.length === 0}
        emptyText="No deliverables listed yet."
      >
        <div className="space-y-2">
          {brief.deliverables.map((deliverable) => (
            <EditableItem
              key={deliverable.id}
              id={deliverable.id}
              text={deliverable.text}
              onSave={(newText) => onEditDeliverable(deliverable.id, newText)}
              onDelete={() => onDeleteItem('deliverables', deliverable.id, deliverable.text)}
              leading={
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={deliverable.done}
                  aria-label={`Mark "${deliverable.text}" as ${deliverable.done ? 'incomplete' : 'complete'}`}
                  onClick={() => onToggleDeliverable(deliverable.id)}
                  className="cursor-pointer text-[var(--text-secondary)] hover:text-[var(--accent-fg)] transition-colors"
                >
                  {deliverable.done ? (
                    <CheckSquare className="w-4 h-4" style={{ color: 'var(--green-fg)' }} />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>
              }
            >
              <div className="flex items-center gap-2 text-[11px]">
                {deliverable.source === 'confirmed' ? (
                  <span
                    className="app-ui rounded-full px-2 py-0.5 font-semibold"
                    style={{ background: 'var(--green-bg)', color: 'var(--green-fg)' }}
                  >
                    Confirmed scope
                  </span>
                ) : (
                  <span
                    className="app-ui rounded-full px-2 py-0.5 font-semibold border"
                    style={{
                      background: 'var(--amber-bg)',
                      borderColor: 'var(--amber-border)',
                      color: 'var(--amber-fg)',
                    }}
                  >
                    Pending confirmation
                  </span>
                )}
              </div>
            </EditableItem>
          ))}
        </div>
      </Section>

      <Section
        id="section-questions"
        title="Questions for the client"
        tourId="questions"
        count={brief.questions.length}
        accent="indigo"
        icon={<HelpCircle className="w-4 h-4" aria-hidden="true" />}
        onAdd={(text) => handleAddItem('questions', text)}
        addPlaceholder="Add client question..."
        isEmpty={brief.questions.length === 0}
        emptyText="No open questions — ready to estimate!"
      >
        <p className="mb-3 text-xs font-medium text-[var(--text-secondary)]" aria-live="polite">
          Answered {answeredQuestionCount} · Open {openQuestionCount} · Conflicting {conflictingQuestionCount}
        </p>
        <ol className="space-y-2 list-none p-0 m-0">
          {brief.questions.map((question, questionIndex) => {
            const badge = PRIORITY_BADGES[question.priority] ?? PRIORITY_BADGES.clarify;
            return (
              <li
                key={question.id}
                draggable
                onDragStart={() => setDragIndex(questionIndex)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== questionIndex) {
                    onReorderQuestion(dragIndex, questionIndex);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
              >
                <EditableItem
                  id={question.id}
                  text={question.text}
                  onSave={(newText) => onEditQuestion(question.id, newText)}
                  onDelete={() =>
                    onDeleteItem(
                      'questions',
                      question.id,
                      `question #${questionIndex + 1}`
                    )
                  }
                  leading={
                    <div className="flex items-center gap-1">
                      <span
                        title="Drag to reorder"
                        className="text-[var(--text-muted)] cursor-grab active:cursor-grabbing hidden sm:inline"
                        aria-hidden="true"
                      >
                        <GripVertical className="w-3.5 h-3.5" />
                      </span>
                      <span
                        className="app-ui inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold tabular-nums"
                        style={{
                          background: 'var(--accent-soft)',
                          color: 'var(--accent-fg)',
                        }}
                      >
                        {questionIndex + 1}
                      </span>
                    </div>
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <div className="question-metadata flex min-w-0 basis-full flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:basis-auto">
                      <span
                        className="question-priority-badge app-ui shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 font-semibold border uppercase tracking-wide text-[10px]"
                        style={{
                          background: badge.bg,
                          borderColor: badge.border,
                          color: badge.fg,
                        }}
                      >
                        {badge.label}
                      </span>
                      <span className="app-ui text-[var(--text-muted)]">
                        {CATEGORY_MAP[question.category]?.label ?? question.category}
                      </span>
                      <span
                        className="app-ui shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 font-semibold"
                        style={{
                          background:
                            question.status === 'answered'
                              ? 'var(--green-bg)'
                              : question.status === 'conflicting'
                                ? 'var(--rose-bg)'
                                : 'var(--bg-subtle)',
                          color:
                            question.status === 'answered'
                              ? 'var(--green-fg)'
                              : question.status === 'conflicting'
                                ? 'var(--rose-fg)'
                                : 'var(--text-muted)',
                        }}
                      >
                        {question.status === 'answered'
                          ? 'Answered'
                          : question.status === 'conflicting'
                            ? 'Conflicting'
                            : 'Open'}
                      </span>
                      <code className="app-ui max-w-full break-all text-[10px] text-[var(--text-muted)]">
                        {question.id}
                      </code>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={questionIndex === 0}
                        onClick={() =>
                          onReorderQuestion(questionIndex, questionIndex - 1)
                        }
                        aria-label={`Move question ${questionIndex + 1} up`}
                        title="Move up"
                        className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={questionIndex === brief.questions.length - 1}
                        onClick={() =>
                          onReorderQuestion(questionIndex, questionIndex + 1)
                        }
                        aria-label={`Move question ${questionIndex + 1} down`}
                        title="Move down"
                        className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {question.answerQuote && (
                    <p className="pt-1 text-xs text-[var(--text-secondary)]">
                      Client reply: “{question.answerQuote.text}”
                    </p>
                  )}
                </EditableItem>
              </li>
            );
          })}
        </ol>
      </Section>

      {brief.conflicts.some(
        (conflict) =>
          conflict.status === 'conflicting' || conflict.status === 'to-be-confirmed'
      ) || confirmationConflicts.length > 0 ? (
        <section
          aria-labelledby="conflicts-heading"
          className="glass-card p-4 sm:p-5 space-y-3"
          style={{ borderColor: 'var(--rose-border)' }}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" style={{ color: 'var(--rose-fg)' }} aria-hidden="true" />
            <h3 id="conflicts-heading" className="font-semibold text-[var(--text-primary)]">
              Conflicting client details
            </h3>
          </div>
          {brief.conflicts
            .filter(
              (conflict) =>
                conflict.status === 'conflicting' || conflict.status === 'to-be-confirmed'
            )
            .map((conflict) => (
              <div key={conflict.id} className="rounded-xl border p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {CATEGORY_MAP[conflict.category]?.label ?? conflict.category}
                  </p>
                  {conflict.status === 'to-be-confirmed' && (
                    <span className="text-xs font-semibold text-[var(--rose-fg)]">
                      To be confirmed
                    </span>
                  )}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <blockquote className="rounded-lg p-3 text-sm text-[var(--text-primary)]" style={{ background: 'var(--bg-subtle)' }}>
                    <span className="block text-xs font-semibold text-[var(--text-muted)]">Previously stated</span>
                    “{conflict.oldQuote.text}”
                  </blockquote>
                  <blockquote className="rounded-lg p-3 text-sm text-[var(--text-primary)]" style={{ background: 'var(--bg-subtle)' }}>
                    <span className="block text-xs font-semibold text-[var(--text-muted)]">New reply</span>
                    “{conflict.newQuote.text}”
                  </blockquote>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onResolveConflict(conflict.id, 'keep-old')}
                    className="rounded-full border px-3 py-2 text-sm font-semibold text-[var(--text-primary)]"
                  >
                    Keep old
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveConflict(conflict.id, 'use-new')}
                    className="btn-accent rounded-full px-3 py-2 text-sm font-semibold"
                  >
                    Use new
                  </button>
                  <button
                    type="button"
                    disabled={conflict.status === 'to-be-confirmed'}
                    onClick={() => onResolveConflict(conflict.id, 'to-be-confirmed')}
                    className="rounded-full border px-3 py-2 text-sm font-semibold text-[var(--text-primary)] disabled:opacity-50"
                  >
                    Mark To be confirmed
                  </button>
                </div>
              </div>
            ))}
          {confirmationConflicts.map((item) => (
            <div key={`confirmation-${item.id}`} className="rounded-xl border p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {CATEGORY_MAP[item.category]?.label ?? item.category}
                </p>
                {item.clientConfirmationStatus === 'to-be-confirmed' && (
                  <span className="text-xs font-semibold text-[var(--rose-fg)]">
                    To be confirmed
                  </span>
                )}
              </div>
              <blockquote className="rounded-lg p-3 text-sm text-[var(--text-primary)]" style={{ background: 'var(--bg-subtle)' }}>
                <span className="block text-xs font-semibold text-[var(--text-muted)]">Previously confirmed item</span>
                “{item.text}”
              </blockquote>
              <p className="text-sm text-[var(--text-secondary)]">
                Client note: {item.clientNote || 'No note provided.'}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onResolveClientConfirmation(item.id, 'keep')}
                  className="rounded-full border px-3 py-2 text-sm font-semibold text-[var(--text-primary)]"
                >
                  Keep item
                </button>
                <button
                  type="button"
                  onClick={() => onResolveClientConfirmation(item.id, 'remove')}
                  className="btn-accent rounded-full px-3 py-2 text-sm font-semibold"
                >
                  Remove item
                </button>
                <button
                  type="button"
                  disabled={item.clientConfirmationStatus === 'to-be-confirmed'}
                  onClick={() => onResolveClientConfirmation(item.id, 'to-be-confirmed')}
                  className="rounded-full border px-3 py-2 text-sm font-semibold text-[var(--text-primary)] disabled:opacity-50"
                >
                  Mark To be confirmed
                </button>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <Section
        id="section-notes"
        title="Notes"
        accent="indigo"
        icon={<NotebookPen className="w-4 h-4" aria-hidden="true" />}
      >
        <label htmlFor="brief-notes" className="sr-only">
          Additional brief notes
        </label>
        <textarea
          id="brief-notes"
          value={brief.notes}
          onChange={(e) => onUpdateNotes(e.target.value)}
          placeholder="Add internal scoping notes, assumptions to double-check, or call takeaways..."
          className="auto-textarea select-text w-full rounded-xl p-3 text-sm border transition-colors focus:border-[var(--accent-start)]"
          style={{
            minHeight: '92px',
            background: 'var(--bg-base)',
            borderColor: 'var(--border-glass)',
            color: 'var(--text-primary)',
          }}
        />
      </Section>

      <Section
        id="section-client-reply"
        title="Client reply"
        accent="indigo"
        icon={<MessageSquareQuote className="w-4 h-4" aria-hidden="true" />}
      >
        <div className="space-y-3">
          <label htmlFor="client-reply" className="sr-only">
            Paste the client’s reply to update this brief
          </label>
          <textarea
            id="client-reply"
            data-tour="reply"
            value={replyDraft}
            onChange={(event) => setReplyDraft(event.target.value)}
            placeholder="Paste the client’s clarification or reply here..."
            className="auto-textarea select-text w-full rounded-xl p-3 text-sm border transition-colors focus:border-[var(--accent-start)]"
            style={{
              minHeight: '92px',
              background: 'var(--bg-base)',
              borderColor: 'var(--border-glass)',
              color: 'var(--text-primary)',
            }}
          />
            <p className="text-xs text-[var(--text-muted)]">
              To answer a specific question, use its ID as <code>question-id: answer</code>. Other replies are matched to clearly stated fields.
            </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              data-tour="merge-reply"
              disabled={!replyDraft.trim()}
              onClick={() => {
                if (onMergeReply(replyDraft)) setReplyDraft('');
              }}
              className="btn-accent rounded-full px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed"
            >
              Merge reply
            </button>
            {latestReplyChange &&
              latestReplyChange.beforeScore !== undefined &&
              latestReplyChange.afterScore !== undefined && (
                <p className="text-sm font-medium text-[var(--text-secondary)]" aria-live="polite">
                  Completeness:{' '}
                  {latestReplyChange.beforeScore}% → {latestReplyChange.afterScore}%
                </p>
              )}
          </div>
        </div>
      </Section>

      <details className="glass-card p-4">
        <summary className="app-ui cursor-pointer select-none font-semibold text-sm text-[var(--text-primary)]">
          Change log ({brief.changeLog?.length ?? 0})
        </summary>
        {brief.changeLog?.length ? (
          <ol className="mt-3 space-y-2 border-l border-[var(--border-glass)] pl-4">
            {brief.changeLog
              .slice()
              .reverse()
              .map((entry) => (
                <li key={entry.id} className="text-sm">
                  <p className="font-medium text-[var(--text-primary)]">
                    {entry.action}
                    {entry.action === 'reply merged' &&
                      entry.beforeScore !== undefined &&
                      entry.afterScore !== undefined &&
                      ` · ${entry.beforeScore}% → ${entry.afterScore}%`}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">{entry.detail}</p>
                  <time className="text-xs text-[var(--text-muted)]" dateTime={entry.time}>
                    {new Date(entry.time).toLocaleString()}
                  </time>
                </li>
              ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-[var(--text-muted)]">No changes recorded yet.</p>
        )}
      </details>
    </div>
  );
}
