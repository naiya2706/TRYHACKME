import { useCallback, useEffect, useReducer } from 'react';
import { analyzeRequest } from '../engine/analyzer';
import { CATEGORY_LIST, CATEGORY_MAP } from '../engine/categories';
import { CLIENT_REPLY_SEPARATOR } from '../engine/types';
import {
  isClientConfirmationReply,
  parseClientConfirmation,
} from '../lib/replyFormat';
import type {
  Brief,
  BriefConflict,
  Category,
  ChangeLogAction,
  ChangeLogEntry,
  ConflictField,
  ConflictStatus,
  DeliverableItem,
  Item,
  MissingItem,
  MissingPriority,
  QuestionItem,
  Span,
  UnclearItem,
} from '../engine/types';
import { readValidatedStorage, writeStorage } from '../lib/storage';

export type BriefRecord = Brief & {
  id: string;
  title: string;
  notes: string;
  updatedAt: string;
  replySpans: Span[];
  changeLog: ChangeLogEntry[];
  transient?: boolean;
};

export type SectionKey = 'confirmed' | 'unclear' | 'missing' | 'deliverables' | 'questions';

export type UndoSnapshot = {
  id: string;
  label: string;
  previousBrief: BriefRecord;
};

export type StoreState = {
  inputText: string;
  activeBrief: BriefRecord | null;
  history: BriefRecord[];
  liveMode: boolean;
  undoSnapshot: UndoSnapshot | null;
  storageRecovered?: boolean;
};

const HISTORY_KEY = 'briefready:history';
const ACTIVE_KEY = 'briefready:active';
const LIVE_MODE_KEY = 'briefready:live-mode';
const MAX_HISTORY = 20;

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isValidSpan(value: unknown, original: string): value is Span {
  if (!isObject(value)) return false;
  return (
    typeof value.start === 'number' &&
    Number.isInteger(value.start) &&
    typeof value.end === 'number' &&
    Number.isInteger(value.end) &&
    value.start >= 0 &&
    value.end > value.start &&
    value.end <= original.length &&
    isString(value.text) &&
    value.text.length > 0 &&
    original.slice(value.start, value.end) === value.text
  );
}

function isValidPersistedBrief(value: unknown): value is BriefRecord {
  if (!isObject(value) || !isString(value.original)) return false;
  if (
    !isString(value.id) ||
    !isString(value.title) ||
    !isString(value.createdAt) ||
    !isString(value.updatedAt) ||
    (value.notes !== undefined && !isString(value.notes)) ||
    typeof value.completeness !== 'number' ||
    !Number.isFinite(value.completeness)
  ) {
    return false;
  }

  const isItemList = (items: unknown, requireQuote: boolean) =>
    Array.isArray(items) &&
    items.every(
      (item) =>
        isObject(item) &&
        isString(item.id) &&
        isString(item.text) &&
        isString(item.category) &&
        (item.clientConfirmationStatus === undefined ||
          ['confirmed', 'conflicting', 'kept', 'to-be-confirmed'].includes(
            String(item.clientConfirmationStatus)
          )) &&
        (item.clientNote === undefined || isString(item.clientNote)) &&
        (item.quote === undefined
          ? !requireQuote
          : isValidSpan(item.quote, value.original as string))
    );
  const isMissingList = (items: unknown) =>
    Array.isArray(items) &&
    items.every(
      (item) =>
        isObject(item) &&
        isString(item.id) &&
        isString(item.text) &&
        isString(item.category) &&
        ['critical', 'important', 'nice'].includes(String(item.priority)) &&
        isString(item.question)
    );
  const isSpanList = (spans: unknown) =>
    Array.isArray(spans) && spans.every((span) => isValidSpan(span, value.original as string));

  if (
    !isItemList(value.confirmed, true) ||
    !isItemList(value.unclear, true) ||
    !isMissingList(value.missing) ||
    !Array.isArray(value.deliverables) ||
    !value.deliverables.every(
      (item) =>
        isObject(item) &&
        isString(item.id) &&
        isString(item.text) &&
        isString(item.category) &&
        typeof item.done === 'boolean' &&
        ['confirmed', 'pending'].includes(String(item.source))
    ) ||
    !Array.isArray(value.questions) ||
    !value.questions.every(
      (question) =>
        isObject(question) &&
        isString(question.id) &&
        isString(question.text) &&
        isString(question.category) &&
        ['critical', 'important', 'nice', 'clarify'].includes(String(question.priority)) &&
        (question.answerQuote === undefined ||
          isValidSpan(question.answerQuote, value.original as string)) &&
        ['open', 'answered', 'conflicting'].includes(String(question.status ?? 'open'))
    )
  ) {
    return false;
  }

  if (value.replySpans !== undefined && !isSpanList(value.replySpans)) return false;
  if (
    value.changeLog !== undefined &&
    (!Array.isArray(value.changeLog) ||
      !value.changeLog.every(
        (entry) =>
          isObject(entry) &&
          isString(entry.id) &&
          isString(entry.time) &&
          isString(entry.action) &&
          isString(entry.detail)
      ))
  ) {
    return false;
  }
  if (
    value.outOfScope !== undefined &&
    (!Array.isArray(value.outOfScope) ||
      !value.outOfScope.every(
        (item) =>
          isObject(item) &&
          isString(item.id) &&
          isString(item.text) &&
          isString(item.category) &&
          isValidSpan(item.quote, value.original as string)
      ))
  ) {
    return false;
  }
  if (
    value.conflicts !== undefined &&
    (!Array.isArray(value.conflicts) ||
      !value.conflicts.every(
        (conflict) =>
          isObject(conflict) &&
          isString(conflict.id) &&
          isString(conflict.category) &&
          ['conflicting', 'keep-old', 'use-new', 'to-be-confirmed'].includes(
            String(conflict.status)
          ) &&
          isValidSpan(conflict.oldQuote, value.original as string) &&
          isValidSpan(conflict.newQuote, value.original as string)
      ))
  ) {
    return false;
  }
  return true;
}

function makeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function deriveTitle(text: string, fallback = 'Untitled Brief'): string {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (!cleaned) return fallback;
  const firstLine = text.trim().split(/\r?\n/)[0]?.trim() ?? cleaned;
  const candidate = firstLine.length > 120 ? `${firstLine.slice(0, 120).trim()}…` : firstLine;
  return candidate || fallback;
}

function recalculateCompleteness(brief: BriefRecord): number {
  if (!brief.original.trim()) return 0;
  const confirmedCats = new Set(brief.confirmed.map((c) => c.category));
  const totalWeight = CATEGORY_LIST.reduce((sum, c) => sum + c.weight, 0);
  const confirmedWeight = CATEGORY_LIST.reduce(
    (sum, c) => (confirmedCats.has(c.id) ? sum + c.weight : sum),
    0
  );
  const raw = (confirmedWeight / totalWeight) * 100;
  const penalty = Math.min(24, brief.unclear.length * 3);
  const conflictPenalty = Math.min(
    24,
    (brief.conflicts ?? []).filter(
      (conflict) => conflict.status === 'conflicting' || conflict.status === 'to-be-confirmed'
    ).length * 8
  );
  return Math.max(0, Math.min(100, Math.round(raw - penalty - conflictPenalty)));
}

function upsertHistory(history: BriefRecord[], record: BriefRecord): BriefRecord[] {
  const filtered = history.filter((item) => item.id !== record.id);
  return [record, ...filtered].slice(0, MAX_HISTORY);
}

function saveHistory(history: BriefRecord[], record: BriefRecord): BriefRecord[] {
  return record.transient ? history : upsertHistory(history, record);
}

export type Action =
  | { type: 'SET_INPUT'; text: string }
  | { type: 'GENERATE'; text: string; title?: string; reuseActiveId?: boolean; transient?: boolean }
  | { type: 'MERGE_CLIENT_REPLY'; reply: string }
  | { type: 'RESOLVE_CONFLICT'; id: string; resolution: Exclude<ConflictStatus, 'conflicting'> }
  | {
      type: 'RESOLVE_CLIENT_CONFIRMATION';
      id: string;
      resolution: 'keep' | 'remove' | 'to-be-confirmed';
    }
  | { type: 'SET_LIVE_MODE'; enabled: boolean }
  | { type: 'UPDATE_TITLE'; title: string }
  | { type: 'UPDATE_NOTES'; notes: string }
  | { type: 'EDIT_CONFIRMED'; id: string; text: string }
  | { type: 'EDIT_UNCLEAR'; id: string; text: string; why?: string; question?: string }
  | { type: 'EDIT_MISSING'; id: string; text: string; question?: string; priority?: MissingPriority }
  | { type: 'EDIT_DELIVERABLE'; id: string; text: string }
  | { type: 'TOGGLE_DELIVERABLE'; id: string }
  | { type: 'EDIT_QUESTION'; id: string; text: string }
  | { type: 'REORDER_QUESTION'; fromIndex: number; toIndex: number }
  | { type: 'ADD_ITEM'; section: SectionKey; text: string; category?: Category }
  | { type: 'DELETE_ITEM'; section: SectionKey; id: string; label: string }
  | {
      type: 'MOVE_ITEM';
      from: 'confirmed' | 'unclear' | 'missing';
      to: 'confirmed' | 'unclear' | 'missing';
      id: string;
    }
  | { type: 'RESTORE_UNDO' }
  | { type: 'CLEAR_UNDO' }
  | { type: 'OPEN_HISTORY'; id: string }
  | { type: 'RENAME_HISTORY'; id: string; title: string }
  | { type: 'DELETE_HISTORY'; id: string }
  | { type: 'IMPORT_BRIEF'; brief: BriefRecord }
  | { type: 'NEW_DRAFT' };

function createChange(
  action: ChangeLogAction,
  detail: string,
  beforeScore?: number,
  afterScore?: number
): ChangeLogEntry {
  return {
    id: makeId('change'),
    time: new Date().toISOString(),
    action,
    detail,
    beforeScore,
    afterScore,
  };
}

function commitActive(
  state: StoreState,
  updated: BriefRecord,
  change?: ChangeLogEntry
): StoreState {
  const stamped: BriefRecord = {
    ...updated,
    completeness: recalculateCompleteness(updated),
    changeLog: change ? [...(updated.changeLog ?? []), change] : updated.changeLog ?? [],
    updatedAt: new Date().toISOString(),
  };
  return {
    ...state,
    activeBrief: stamped,
    history: saveHistory(state.history, stamped),
  };
}

function quoteKey(item: { category: Category; quote?: Span }): string | null {
  return item.quote ? `${item.category}:${item.quote.text.toLowerCase()}` : null;
}

function isUnclearItem(item: Item | UnclearItem): item is UnclearItem {
  return (
    'term' in item &&
    typeof item.term === 'string' &&
    'why' in item &&
    typeof item.why === 'string' &&
    'question' in item &&
    typeof item.question === 'string'
  );
}

function clientReplyContainsQuote(quote: Span | undefined, replySpans: Span[]): boolean {
  return Boolean(
    quote &&
      replySpans.some((reply) => quote.start >= reply.start && quote.end <= reply.end)
  );
}

function conflictField(category: Category): ConflictField | null {
  if (
    category === 'deadline' ||
    category === 'budget' ||
    category === 'pages' ||
    category === 'devices' ||
    category === 'platform'
  ) {
    return category;
  }
  return null;
}

function fieldValue(field: ConflictField, item: Item): string {
  if (field === 'pages') {
    const count = item.text.match(/\b(?:includes?|scope includes)\s+(\d+)\b/i);
    if (count) return count[1];
  }
  const raw = item.quote?.text ?? item.text;
  if (field === 'budget') {
    const amount = raw.match(/(?:[$€£₹]\s*|(?:Rs\.?|INR|USD|EUR|GBP|AUD|CAD)\s*)?(\d[\d,]*(?:\.\d{1,2})?)\s*([kKmM])?/);
    if (amount) {
      const multiplier = { k: 1_000, m: 1_000_000 }[
        (amount[2] ?? '').toLowerCase() as 'k' | 'm'
      ] ?? 1;
      const currency = /[$]/.test(raw)
        ? 'usd'
        : /[€]/.test(raw)
          ? 'eur'
          : /[£]/.test(raw)
            ? 'gbp'
            : /[₹]|\b(?:Rs\.?|INR|rupees?)\b/i.test(raw)
              ? 'inr'
              : '';
      return `${Number(amount[1].replace(/,/g, '')) * multiplier}:${currency}`;
    }
  }
  return raw
    .toLowerCase()
    .replace(/^(?:deadline|target date|timeline|budget(?: stated)?|platform(?: \/ tech)?|supported devices|device target|scope includes)\s*:\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function readStructuredAnswers(reply: string, replyStart: number): Map<string, Span> {
  const answers = new Map<string, Span>();
  const stableIds = new Map<number, string>();
  for (const match of reply.matchAll(/^Q(\d+)_ID:\s*(.+)$/gm)) {
    stableIds.set(Number(match[1]), match[2].trim());
  }
  const pattern = /^\s*\[?(q-[\w-]+)\]?\s*:\s*([^\r\n]+)\s*$/gm;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(reply)) !== null) {
    const answer = match[2].trim();
    const localStart = match.index + match[0].indexOf(match[2]) + (match[2].length - match[2].trimStart().length);
    const start = replyStart + localStart;
    answers.set(match[1], {
      start,
      end: start + answer.length,
      text: answer,
    });
  }
  for (const match of reply.matchAll(/^Q(\d+)(?:\s*\[([^\]]+)\])?:\s*(.+)$/gm)) {
    const number = Number(match[1]);
    const id = match[2]?.trim() || stableIds.get(number);
    if (!id) continue;
    const answer = match[3].trim();
    const localStart = match.index + match[0].indexOf(match[3]);
    const start = replyStart + localStart;
    answers.set(id, {
      start,
      end: start + answer.length,
      text: answer,
    });
  }
  return answers;
}

export function mergeClientReply(brief: BriefRecord, replyText: string): BriefRecord {
  if (!replyText.trim()) return brief;
  if (isClientConfirmationReply(replyText)) {
    const responses = parseClientConfirmation(replyText);
    if (!responses) return brief;
    const responsesById = new Map(responses.map((response) => [response.id, response]));
    let agreedCount = 0;
    let disagreedCount = 0;
    let changed = false;
    const confirmed = brief.confirmed.map((item) => {
      const response = responsesById.get(item.id);
      if (!response) return item;
      if (response.decision === 'agree') agreedCount += 1;
      else disagreedCount += 1;
      const status: Item['clientConfirmationStatus'] =
        response.decision === 'agree' ? 'confirmed' : 'conflicting';
      const note = response.decision === 'disagree' ? response.note.trim() || undefined : undefined;
      if (
        item.clientConfirmationStatus === status &&
        item.clientNote === note
      ) {
        return item;
      }
      changed = true;
      return {
        ...item,
        clientConfirmationStatus: status,
        clientNote: note,
      };
    });
    if (!changed) return brief;
    const detail = `Client agreed with ${agreedCount} item(s) and disagreed with ${disagreedCount} item(s).`;
    return {
      ...brief,
      confirmed,
      updatedAt: new Date().toISOString(),
      changeLog: [
        ...(brief.changeLog ?? []),
        createChange('client confirmation merged', detail),
      ],
    };
  }
  if ((brief.replySpans ?? []).some((span) => span.text === replyText)) return brief;

  const replyStart = brief.original.length + CLIENT_REPLY_SEPARATOR.length;
  const original = `${brief.original}${CLIENT_REPLY_SEPARATOR}${replyText}`;
  const replySpan: Span = {
    start: replyStart,
    end: original.length,
    text: replyText,
  };
  const replySpans = [...(brief.replySpans ?? []), replySpan];
  const analyzed = analyzeRequest(original);
  const priorQuotedItems = [...brief.confirmed, ...brief.unclear];
  const priorByQuote = new Map(
    priorQuotedItems.flatMap((item) => {
      const key = quoteKey(item);
      return key ? [[key, item] as const] : [];
    })
  );
  const confirmed: Item[] = analyzed.confirmed.map((item) => {
    const previous = priorByQuote.get(quoteKey(item) ?? '');
    return {
      ...item,
      id: previous?.id ?? item.id,
      text: previous?.edited ? previous.text : item.text,
      edited: previous?.edited,
      clientConfirmationStatus: previous?.clientConfirmationStatus,
      clientNote: previous?.clientNote,
      fromClientReply:
        clientReplyContainsQuote(item.quote, replySpans) || previous?.fromClientReply,
    };
  });
  const unclear: UnclearItem[] = analyzed.unclear.map((item) => {
    const previous = priorByQuote.get(quoteKey(item) ?? '');
    const previousUnclear = previous && isUnclearItem(previous) ? previous : undefined;
    return {
      ...item,
      id: previous?.id ?? item.id,
      text: previous?.edited ? previous.text : item.text,
      why: previousUnclear?.why ?? item.why,
      question: previousUnclear?.question ?? item.question,
      edited: previous?.edited,
      fromClientReply:
        clientReplyContainsQuote(item.quote, replySpans) || previous?.fromClientReply,
    };
  });
  const missing: MissingItem[] = analyzed.missing.map((item) => {
    const previous = brief.missing.find((existing) => existing.category === item.category);
    return previous
      ? {
          ...item,
          id: previous.id,
          text: previous.edited ? previous.text : item.text,
          question: previous.edited ? previous.question : item.question,
          priority: previous.edited ? previous.priority : item.priority,
          edited: previous.edited,
        }
      : item;
  });
  const replyConfirmed = confirmed.filter((item) =>
    clientReplyContainsQuote(item.quote, [replySpan])
  );
  const conflictsByKey = new Map(
    (brief.conflicts ?? []).map((conflict) => [
      `${conflict.category}:${conflict.oldQuote.start}:${conflict.newQuote.start}`,
      conflict,
    ])
  );
  const conflictFields: ConflictField[] = ['deadline', 'budget', 'pages', 'devices', 'platform'];
  for (const field of conflictFields) {
    const newItems = replyConfirmed.filter((item) => conflictField(item.category) === field);
    const previousItems = brief.confirmed.filter(
      (item) => conflictField(item.category) === field && !clientReplyContainsQuote(item.quote, [replySpan])
    );
    for (const oldItem of previousItems) {
      for (const newItem of newItems) {
        if (!oldItem.quote || !newItem.quote) continue;
        const oldValue = fieldValue(field, oldItem);
        const newValue = fieldValue(field, newItem);
        if (!oldValue || !newValue || oldValue === newValue) continue;
        const key = `${field}:${oldItem.quote.start}:${newItem.quote.start}`;
        if (conflictsByKey.has(key)) continue;
        const conflict: BriefConflict = {
          id: `conf-${field}-${oldItem.quote.start}-${newItem.quote.start}`,
          category: field,
          oldQuote: oldItem.quote,
          newQuote: newItem.quote,
          oldValue,
          newValue,
          status: 'conflicting',
        };
        conflictsByKey.set(key, conflict);
      }
    }
  }
  const conflicts = [...conflictsByKey.values()];
  const matchedDeliverableIds = new Set<string>();
  const deliverables: DeliverableItem[] = analyzed.deliverables.map((item) => {
    const previous =
      brief.deliverables.find(
        (existing) =>
          !matchedDeliverableIds.has(existing.id) &&
          existing.category === item.category &&
          existing.source === item.source &&
          existing.text.toLowerCase() === item.text.toLowerCase()
      ) ??
      brief.deliverables.find(
        (existing) =>
          !matchedDeliverableIds.has(existing.id) &&
          existing.category === item.category && existing.source === item.source
      );
    if (!previous) return item;
    matchedDeliverableIds.add(previous.id);
    return { ...item, id: previous.id, done: previous.done };
  });
  const structuredAnswers = readStructuredAnswers(replyText, replyStart);
  const answeredQuotes = new Map<Category, Span>();
  for (const item of replyConfirmed) {
    if (item.quote) answeredQuotes.set(item.category, item.quote);
  }
  const conflictingCategories = new Set(
    conflicts
      .filter((conflict) => conflict.status === 'conflicting')
      .map((conflict) => conflict.category)
  );
  const analyzedQuestions = analyzed.questions.map((item) => {
    const previous =
      brief.questions.find((existing) => existing.id === item.id) ??
      brief.questions.find(
        (existing) =>
          existing.category === item.category &&
          existing.id.startsWith(item.id.startsWith('q-unclear-') ? 'q-unclear-' : 'q-missing-') &&
          existing.text === item.text
      );
    return previous ? { ...item, id: previous.id, text: previous.text } : item;
  });
  const questionIds = new Set(analyzedQuestions.map((question) => question.id));
  const preservedQuestions = brief.questions.filter(
    (question) => {
      const field = conflictField(question.category);
      return (
        !questionIds.has(question.id) &&
        (!question.id.startsWith('q-missing-') && !question.id.startsWith('q-unclear-') ||
          question.status === 'answered' ||
          question.status === 'conflicting' ||
          (!question.id.startsWith('q-unclear-') &&
            (answeredQuotes.has(question.category) || structuredAnswers.has(question.id))) ||
          (field !== null && conflictingCategories.has(field)))
      );
    }
  );
  for (const conflictCategory of conflictingCategories) {
    if (analyzedQuestions.some((question) => question.category === conflictCategory)) continue;
    const meta = CATEGORY_MAP[conflictCategory];
    analyzedQuestions.push({
      id: `q-${conflictCategory}-conflict`,
      text: meta.missingQuestion,
      category: conflictCategory,
      priority: meta.priority,
      status: 'open',
    });
  }
  const questions = [...analyzedQuestions, ...preservedQuestions].map((question) => {
    const field = conflictField(question.category);
    const isConflicting = field !== null && conflictingCategories.has(field);
    const answerQuote =
      structuredAnswers.get(question.id) ??
      (!question.id.startsWith('q-unclear-') ? answeredQuotes.get(question.category) : undefined) ??
      question.answerQuote;
    return {
      ...question,
      status: isConflicting ? 'conflicting' as const : answerQuote ? 'answered' as const : 'open' as const,
      answerQuote,
    };
  });
  const beforeScore = brief.completeness;
  const confirmedCategories = new Set(confirmed.map((item) => item.category));
  const totalWeight = CATEGORY_LIST.reduce((sum, item) => sum + item.weight, 0);
  const confirmedWeight = CATEGORY_LIST.reduce(
    (sum, item) => (confirmedCategories.has(item.id) ? sum + item.weight : sum),
    0
  );
  const completeness = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        (confirmedWeight / totalWeight) * 100 -
          Math.min(24, unclear.length * 3) -
          Math.min(24, conflicts.filter((conflict) => conflict.status === 'conflicting').length * 8)
      )
    )
  );
  const changeLog = [
    ...(brief.changeLog ?? []),
    createChange('reply merged', 'Merged a client reply.', beforeScore, completeness),
  ];

  return {
    ...analyzed,
    original,
    confirmed,
    unclear,
    missing,
    deliverables,
    questions,
    outOfScope: analyzed.outOfScope,
    conflicts,
    completeness,
    createdAt: brief.createdAt,
    id: brief.id,
    title: brief.title,
    notes: brief.notes,
    updatedAt: new Date().toISOString(),
    replySpans,
    changeLog,
  };
}

export function reducer(state: StoreState, action: Action): StoreState {
  switch (action.type) {
    case 'SET_INPUT':
      return { ...state, inputText: action.text };

    case 'SET_LIVE_MODE':
      return { ...state, liveMode: action.enabled };

    case 'GENERATE': {
      const trimmed = action.text.trim();
      if (!trimmed) {
        return { ...state, activeBrief: null, undoSnapshot: null };
      }
      const analyzed = analyzeRequest(action.text);
      const shouldReuse =
        action.reuseActiveId &&
        state.activeBrief &&
        state.activeBrief.id;
      const id = shouldReuse ? state.activeBrief!.id : makeId('brief');
      const title =
        action.title ??
        (shouldReuse && state.activeBrief?.title
          ? state.activeBrief.title
          : deriveTitle(action.text));
      const notes = shouldReuse ? state.activeBrief?.notes ?? '' : '';
      const changeLog = shouldReuse
        ? state.activeBrief?.changeLog ?? []
        : [createChange('created', 'Created the brief.')];

      const record: BriefRecord = {
        ...analyzed,
        id,
        title,
        notes,
        updatedAt: new Date().toISOString(),
        replySpans: shouldReuse ? state.activeBrief?.replySpans ?? [] : [],
        changeLog,
        transient: action.transient || undefined,
      };

      return {
        ...state,
        inputText: action.text,
        activeBrief: record,
        history: saveHistory(state.history, record),
        undoSnapshot: null,
      };
    }

    case 'MERGE_CLIENT_REPLY': {
      if (!state.activeBrief || !action.reply.trim()) return state;
      const activeBrief = mergeClientReply(state.activeBrief, action.reply);
      if (activeBrief === state.activeBrief) return state;
      return {
        ...state,
        inputText: activeBrief.original,
        activeBrief,
        history: saveHistory(state.history, activeBrief),
        undoSnapshot: null,
      };
    }

    case 'RESOLVE_CONFLICT': {
      if (!state.activeBrief) return state;
      const conflict = (state.activeBrief.conflicts ?? []).find((item) => item.id === action.id);
      if (
        !conflict ||
        (conflict.status !== 'conflicting' && conflict.status !== 'to-be-confirmed')
      ) {
        return state;
      }
      let confirmed = state.activeBrief.confirmed;
      if (action.resolution === 'keep-old') {
        confirmed = confirmed.filter(
          (item) =>
            item.quote?.start !== conflict.newQuote.start ||
            item.quote?.end !== conflict.newQuote.end
        );
      } else if (action.resolution === 'use-new') {
        confirmed = confirmed.filter(
          (item) =>
            item.quote?.start !== conflict.oldQuote.start ||
            item.quote?.end !== conflict.oldQuote.end
        );
      } else {
        confirmed = confirmed.filter(
          (item) =>
            !(
              (item.quote?.start === conflict.oldQuote.start &&
                item.quote?.end === conflict.oldQuote.end) ||
              (item.quote?.start === conflict.newQuote.start &&
                item.quote?.end === conflict.newQuote.end)
            )
        );
      }
      const conflicts = state.activeBrief.conflicts.map((item) =>
        item.id === conflict.id ? { ...item, status: action.resolution } : item
      );
      const remainingConflict = conflicts.some(
        (item) =>
          item.category === conflict.category &&
          item.status === 'conflicting'
      );
      const questions = state.activeBrief.questions.map((question) =>
        question.category !== conflict.category
          ? question
          : {
              ...question,
              status: remainingConflict
                ? 'conflicting' as const
                : action.resolution === 'to-be-confirmed'
                  ? 'open' as const
                  : 'answered' as const,
              answerQuote:
                action.resolution === 'keep-old'
                  ? conflict.oldQuote
                  : action.resolution === 'use-new'
                    ? conflict.newQuote
                    : undefined,
            }
      );
      const detail =
        action.resolution === 'to-be-confirmed'
          ? `Marked the ${conflict.category} conflict to be confirmed.`
          : `Kept the ${action.resolution === 'keep-old' ? 'original' : 'new'} ${conflict.category} value.`;
      return commitActive(
        state,
        { ...state.activeBrief, confirmed, conflicts, questions },
        createChange('conflict resolved', detail)
      );
    }

    case 'RESOLVE_CLIENT_CONFIRMATION': {
      if (!state.activeBrief) return state;
      const item = state.activeBrief.confirmed.find(
        (confirmed) =>
          confirmed.id === action.id &&
          (confirmed.clientConfirmationStatus === 'conflicting' ||
            confirmed.clientConfirmationStatus === 'to-be-confirmed')
      );
      if (!item) return state;
      const confirmed =
        action.resolution === 'remove'
          ? state.activeBrief.confirmed.filter((confirmed) => confirmed.id !== item.id)
          : state.activeBrief.confirmed.map((confirmed) =>
              confirmed.id === item.id
                ? {
                    ...confirmed,
                    clientConfirmationStatus:
                      action.resolution === 'keep' ? 'kept' as const : 'to-be-confirmed' as const,
                  }
                : confirmed
            );
      const detail =
        action.resolution === 'remove'
          ? `Removed "${item.text}" from the confirmed brief after client disagreement.`
          : action.resolution === 'keep'
            ? `Kept "${item.text}" in the brief after client disagreement.`
            : `Marked "${item.text}" for further confirmation.`;
      return commitActive(
        state,
        { ...state.activeBrief, confirmed },
        createChange('conflict resolved', detail)
      );
    }

    case 'UPDATE_TITLE': {
      if (!state.activeBrief) return state;
      return commitActive(
        state,
        { ...state.activeBrief, title: action.title },
        createChange('item edited', 'Updated the brief title.')
      );
    }

    case 'UPDATE_NOTES': {
      if (!state.activeBrief) return state;
      return commitActive(state, { ...state.activeBrief, notes: action.notes });
    }

    case 'EDIT_CONFIRMED': {
      if (!state.activeBrief) return state;
      const confirmed = state.activeBrief.confirmed.map((item) =>
        item.id === action.id ? { ...item, text: action.text, edited: true } : item
      );
      return commitActive(
        state,
        { ...state.activeBrief, confirmed },
        createChange('item edited', 'Edited a confirmed requirement.')
      );
    }

    case 'EDIT_UNCLEAR': {
      if (!state.activeBrief) return state;
      const unclear = state.activeBrief.unclear.map((item) =>
        item.id === action.id
          ? {
              ...item,
              text: action.text,
              why: action.why ?? item.why,
              question: action.question ?? item.question,
              edited: true,
            }
          : item
      );
      return commitActive(
        state,
        { ...state.activeBrief, unclear },
        createChange('item edited', 'Edited unclear wording.')
      );
    }

    case 'EDIT_MISSING': {
      if (!state.activeBrief) return state;
      const missing = state.activeBrief.missing.map((item) =>
        item.id === action.id
          ? {
              ...item,
              text: action.text,
              question: action.question ?? item.question,
              priority: action.priority ?? item.priority,
              edited: true,
            }
          : item
      );
      return commitActive(
        state,
        { ...state.activeBrief, missing },
        createChange('item edited', 'Edited a missing decision.')
      );
    }

    case 'EDIT_DELIVERABLE': {
      if (!state.activeBrief) return state;
      const deliverables = state.activeBrief.deliverables.map((d) =>
        d.id === action.id ? { ...d, text: action.text } : d
      );
      return commitActive(
        state,
        { ...state.activeBrief, deliverables },
        createChange('item edited', 'Edited a deliverable.')
      );
    }

    case 'TOGGLE_DELIVERABLE': {
      if (!state.activeBrief) return state;
      const deliverables = state.activeBrief.deliverables.map((d) =>
        d.id === action.id ? { ...d, done: !d.done } : d
      );
      return commitActive(
        state,
        { ...state.activeBrief, deliverables },
        createChange('item edited', 'Updated a deliverable status.')
      );
    }

    case 'EDIT_QUESTION': {
      if (!state.activeBrief) return state;
      const questions = state.activeBrief.questions.map((q) =>
        q.id === action.id ? { ...q, text: action.text } : q
      );
      return commitActive(
        state,
        { ...state.activeBrief, questions },
        createChange('item edited', 'Edited a client question.')
      );
    }

    case 'REORDER_QUESTION': {
      if (!state.activeBrief) return state;
      const list = [...state.activeBrief.questions];
      if (
        action.fromIndex < 0 ||
        action.toIndex < 0 ||
        action.fromIndex >= list.length ||
        action.toIndex >= list.length ||
        action.fromIndex === action.toIndex
      ) {
        return state;
      }
      const [moved] = list.splice(action.fromIndex, 1);
      list.splice(action.toIndex, 0, moved);
      return commitActive(
        state,
        { ...state.activeBrief, questions: list },
        createChange('question reordered', 'Reordered client questions.')
      );
    }

    case 'ADD_ITEM': {
      if (!state.activeBrief) return state;
      const text = action.text.trim();
      if (!text) return state;
      const category = action.category ?? 'features';

      if (action.section === 'confirmed') {
        const quoteStart = state.activeBrief.original.indexOf(text);
        if (quoteStart < 0) return state;
        const newItem: Item = {
          id: makeId('conf'),
          text,
          quote: {
            start: quoteStart,
            end: quoteStart + text.length,
            text,
          },
          category,
          edited: true,
        };
        return commitActive(
          state,
          {
            ...state.activeBrief,
            confirmed: [...state.activeBrief.confirmed, newItem],
          },
          createChange('item edited', 'Added a confirmed requirement.')
        );
      }

      if (action.section === 'unclear') {
        const quoteStart = state.activeBrief.original.indexOf(text);
        if (quoteStart < 0) return state;
        const newItem: UnclearItem = {
          id: makeId('unc'),
          text: `Clarify "${text}"`,
          term: text,
          why: 'Added manually as a point needing client clarification.',
          question: `Could you clarify what you mean by "${text}"?`,
          quote: {
            start: quoteStart,
            end: quoteStart + text.length,
            text,
          },
          category,
          edited: true,
        };
        return commitActive(
          state,
          {
            ...state.activeBrief,
            unclear: [...state.activeBrief.unclear, newItem],
          },
          createChange('item edited', 'Added unclear wording for clarification.')
        );
      }

      if (action.section === 'missing') {
        const newItem: MissingItem = {
          id: makeId('miss'),
          text,
          category,
          priority: 'important',
          question: `Can you confirm: ${text}?`,
          edited: true,
        };
        return commitActive(
          state,
          {
            ...state.activeBrief,
            missing: [...state.activeBrief.missing, newItem],
          },
          createChange('item edited', 'Added a missing decision.')
        );
      }

      if (action.section === 'deliverables') {
        const newItem: DeliverableItem = {
          id: makeId('deliv'),
          text,
          done: false,
          source: 'confirmed',
          category,
        };
        return commitActive(
          state,
          {
            ...state.activeBrief,
            deliverables: [...state.activeBrief.deliverables, newItem],
          },
          createChange('item edited', 'Added a deliverable.')
        );
      }

      const newQ: QuestionItem = {
        id: makeId('q'),
        text,
        category,
        priority: 'important',
        status: 'open',
      };
      return commitActive(
        state,
        {
          ...state.activeBrief,
          questions: [...state.activeBrief.questions, newQ],
        },
        createChange('item edited', 'Added a client question.')
      );
    }

    case 'DELETE_ITEM': {
      if (!state.activeBrief) return state;
      const previousBrief = state.activeBrief;
      let nextBrief: BriefRecord = previousBrief;

      if (action.section === 'confirmed') {
        nextBrief = {
          ...previousBrief,
          confirmed: previousBrief.confirmed.filter((i) => i.id !== action.id),
        };
      } else if (action.section === 'unclear') {
        nextBrief = {
          ...previousBrief,
          unclear: previousBrief.unclear.filter((i) => i.id !== action.id),
        };
      } else if (action.section === 'missing') {
        nextBrief = {
          ...previousBrief,
          missing: previousBrief.missing.filter((i) => i.id !== action.id),
        };
      } else if (action.section === 'deliverables') {
        nextBrief = {
          ...previousBrief,
          deliverables: previousBrief.deliverables.filter((i) => i.id !== action.id),
        };
      } else if (action.section === 'questions') {
        nextBrief = {
          ...previousBrief,
          questions: previousBrief.questions.filter((i) => i.id !== action.id),
        };
      }

      const withLog = commitActive(
        state,
        nextBrief,
        createChange('item deleted', `Deleted ${action.label}.`)
      );
      return {
        ...withLog,
        undoSnapshot: {
          id: makeId('undo'),
          label: action.label,
          previousBrief,
        },
      };
    }

    case 'MOVE_ITEM': {
      if (!state.activeBrief || action.from === action.to) return state;
      const brief = state.activeBrief;
      let sourceItem: Item | UnclearItem | MissingItem | undefined;

      let nextConfirmed = [...brief.confirmed];
      let nextUnclear = [...brief.unclear];
      let nextMissing = [...brief.missing];

      if (action.from === 'confirmed') {
        sourceItem = nextConfirmed.find((i) => i.id === action.id);
        nextConfirmed = nextConfirmed.filter((i) => i.id !== action.id);
      } else if (action.from === 'unclear') {
        sourceItem = nextUnclear.find((i) => i.id === action.id);
        nextUnclear = nextUnclear.filter((i) => i.id !== action.id);
      } else {
        sourceItem = nextMissing.find((i) => i.id === action.id);
        nextMissing = nextMissing.filter((i) => i.id !== action.id);
      }

      if (!sourceItem) return state;

      if (action.to === 'confirmed') {
        if (
          !sourceItem.quote ||
          sourceItem.quote.start < 0 ||
          sourceItem.quote.end <= sourceItem.quote.start ||
          sourceItem.quote.end > brief.original.length ||
          brief.original.slice(sourceItem.quote.start, sourceItem.quote.end) !== sourceItem.quote.text
        ) {
          return state;
        }
        const label =
          'term' in sourceItem
            ? `Confirmed: ${sourceItem.term}`
            : sourceItem.text;
        nextConfirmed.push({
          id: makeId('conf'),
          text: label,
          quote: sourceItem.quote,
          category: sourceItem.category,
          edited: true,
        });
      } else if (action.to === 'unclear') {
        if (
          !sourceItem.quote ||
          sourceItem.quote.start < 0 ||
          sourceItem.quote.end <= sourceItem.quote.start ||
          sourceItem.quote.end > brief.original.length ||
          brief.original.slice(sourceItem.quote.start, sourceItem.quote.end) !==
            sourceItem.quote.text
        ) {
          return state;
        }
        const term = sourceItem.quote?.text ?? sourceItem.text;
        nextUnclear.push({
          id: makeId('unc'),
          text: `Clarify "${term}"`,
          term,
          why: 'Moved here for client clarification.',
          question:
            'question' in sourceItem
              ? sourceItem.question
              : `Could you clarify the specific details for "${term}"?`,
          quote: sourceItem.quote,
          category: sourceItem.category,
          edited: true,
        });
      } else {
        nextMissing.push({
          id: makeId('miss'),
          text: sourceItem.text,
          category: sourceItem.category,
          priority: 'important',
          question:
            'question' in sourceItem
              ? sourceItem.question
              : `What has been decided regarding ${sourceItem.text}?`,
          quote: sourceItem.quote,
          edited: true,
        });
      }

      return commitActive(
        state,
        {
          ...brief,
          confirmed: nextConfirmed,
          unclear: nextUnclear,
          missing: nextMissing,
        },
        createChange('item moved', 'Moved an item between sections.')
      );
    }

    case 'RESTORE_UNDO': {
      if (!state.undoSnapshot) return state;
      const restored = state.undoSnapshot.previousBrief;
      return {
        ...state,
        activeBrief: restored,
        history: saveHistory(state.history, restored),
        undoSnapshot: null,
      };
    }

    case 'CLEAR_UNDO':
      return { ...state, undoSnapshot: null };

    case 'OPEN_HISTORY': {
      const found = state.history.find((h) => h.id === action.id);
      if (!found) return state;
      return {
        ...state,
        inputText: found.original,
        activeBrief: found,
        undoSnapshot: null,
      };
    }

    case 'RENAME_HISTORY': {
      const title = action.title.trim() || 'Untitled Brief';
      const history = state.history.map((h) =>
        h.id === action.id ? { ...h, title, updatedAt: new Date().toISOString() } : h
      );
      const activeBrief =
        state.activeBrief?.id === action.id
          ? { ...state.activeBrief, title }
          : state.activeBrief;
      return { ...state, history, activeBrief };
    }

    case 'DELETE_HISTORY': {
      const history = state.history.filter((h) => h.id !== action.id);
      const activeBrief =
        state.activeBrief?.id === action.id ? null : state.activeBrief;
      return { ...state, history, activeBrief };
    }

    case 'IMPORT_BRIEF': {
      const imported: BriefRecord = {
        ...action.brief,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...state,
        inputText: imported.original,
        activeBrief: imported,
        history: saveHistory(state.history, imported),
        undoSnapshot: null,
      };
    }

    case 'NEW_DRAFT':
      return {
        ...state,
        inputText: '',
        activeBrief: null,
        undoSnapshot: null,
      };

    default:
      return state;
  }
}

function initState(): StoreState {
  const historyRead = readValidatedStorage<BriefRecord[]>(
    HISTORY_KEY,
    [],
    (value): value is BriefRecord[] =>
      Array.isArray(value) && value.length <= MAX_HISTORY && value.every(isValidPersistedBrief)
  );
  const history = historyRead.value.map((record) => ({
    ...record,
    notes: record.notes ?? '',
    replySpans: record.replySpans ?? [],
    changeLog: record.changeLog ?? [],
    outOfScope: record.outOfScope ?? [],
    conflicts: record.conflicts ?? [],
    questions: (record.questions ?? []).map((question) => ({
      ...question,
      status: question.status ?? 'open',
    })),
  }));
  const activeRead = readValidatedStorage<string | null>(
    ACTIVE_KEY,
    null,
    (value): value is string | null => value === null || typeof value === 'string'
  );
  const liveModeRead = readValidatedStorage<boolean>(
    LIVE_MODE_KEY,
    false,
    (value): value is boolean => typeof value === 'boolean'
  );
  const savedActiveId = activeRead.value;
  const liveMode = liveModeRead.value;
  const activeBrief = savedActiveId
    ? history.find((h) => h.id === savedActiveId) ?? history[0] ?? null
    : history[0] ?? null;

  return {
    inputText: activeBrief?.original ?? '',
    activeBrief,
    history,
    liveMode,
    undoSnapshot: null,
    storageRecovered:
      historyRead.recovered || activeRead.recovered || liveModeRead.recovered,
  };
}

function runWithViewTransition(fn: () => void): void {
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const doc = typeof document !== 'undefined' ? (document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<unknown> };
  }) : null;

  if (doc && typeof doc.startViewTransition === 'function' && !reducedMotion) {
    try {
      const transition = doc.startViewTransition(fn);
      void transition.ready.catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'InvalidStateError') return;
        console.error('View transition failed', error);
      });
      return;
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'InvalidStateError')) {
        console.error('View transition failed', error);
      }
    }
  }
  fn();
}

export function useBriefStore() {
  const [state, dispatch] = useReducer(reducer, undefined, initState);

  useEffect(() => {
    writeStorage(HISTORY_KEY, state.history);
  }, [state.history]);

  useEffect(() => {
    writeStorage(ACTIVE_KEY, state.activeBrief?.id ?? null);
  }, [state.activeBrief?.id]);

  useEffect(() => {
    writeStorage(LIVE_MODE_KEY, state.liveMode);
  }, [state.liveMode]);

  const generate = useCallback((
    text: string,
    title?: string,
    reuseActiveId = false,
    transient = false
  ) => {
    runWithViewTransition(() => {
      dispatch({ type: 'GENERATE', text, title, reuseActiveId, transient });
    });
  }, []);

  const openHistoryItem = useCallback((id: string) => {
    runWithViewTransition(() => {
      dispatch({ type: 'OPEN_HISTORY', id });
    });
  }, []);

  return {
    state,
    dispatch,
    generate,
    openHistoryItem,
  };
}
