import { useCallback, useEffect, useReducer } from 'react';
import { analyzeRequest } from '../engine/analyzer';
import { CATEGORY_LIST } from '../engine/categories';
import type {
  Brief,
  Category,
  DeliverableItem,
  Item,
  MissingItem,
  MissingPriority,
  QuestionItem,
  UnclearItem,
} from '../engine/types';
import { readStorage, writeStorage } from './useLocalStorage';

export type BriefRecord = Brief & {
  id: string;
  title: string;
  notes: string;
  updatedAt: string;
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
};

const HISTORY_KEY = 'briefready:history';
const ACTIVE_KEY = 'briefready:active';
const LIVE_MODE_KEY = 'briefready:live-mode';
const MAX_HISTORY = 20;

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
  const candidate = firstLine.length > 44 ? `${firstLine.slice(0, 44).trim()}…` : firstLine;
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
  return Math.max(0, Math.min(100, Math.round(raw - penalty)));
}

function upsertHistory(history: BriefRecord[], record: BriefRecord): BriefRecord[] {
  const filtered = history.filter((item) => item.id !== record.id);
  return [record, ...filtered].slice(0, MAX_HISTORY);
}

export type Action =
  | { type: 'SET_INPUT'; text: string }
  | { type: 'GENERATE'; text: string; title?: string; reuseActiveId?: boolean }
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
  | { type: 'NEW_DRAFT' };

function commitActive(state: StoreState, updated: BriefRecord): StoreState {
  const stamped: BriefRecord = {
    ...updated,
    completeness: recalculateCompleteness(updated),
    updatedAt: new Date().toISOString(),
  };
  return {
    ...state,
    activeBrief: stamped,
    history: upsertHistory(state.history, stamped),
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

      const record: BriefRecord = {
        ...analyzed,
        id,
        title,
        notes,
        updatedAt: new Date().toISOString(),
      };

      return {
        ...state,
        inputText: action.text,
        activeBrief: record,
        history: upsertHistory(state.history, record),
        undoSnapshot: null,
      };
    }

    case 'UPDATE_TITLE': {
      if (!state.activeBrief) return state;
      return commitActive(state, { ...state.activeBrief, title: action.title });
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
      return commitActive(state, { ...state.activeBrief, confirmed });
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
      return commitActive(state, { ...state.activeBrief, unclear });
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
      return commitActive(state, { ...state.activeBrief, missing });
    }

    case 'EDIT_DELIVERABLE': {
      if (!state.activeBrief) return state;
      const deliverables = state.activeBrief.deliverables.map((d) =>
        d.id === action.id ? { ...d, text: action.text } : d
      );
      return commitActive(state, { ...state.activeBrief, deliverables });
    }

    case 'TOGGLE_DELIVERABLE': {
      if (!state.activeBrief) return state;
      const deliverables = state.activeBrief.deliverables.map((d) =>
        d.id === action.id ? { ...d, done: !d.done } : d
      );
      return commitActive(state, { ...state.activeBrief, deliverables });
    }

    case 'EDIT_QUESTION': {
      if (!state.activeBrief) return state;
      const questions = state.activeBrief.questions.map((q) =>
        q.id === action.id ? { ...q, text: action.text } : q
      );
      return commitActive(state, { ...state.activeBrief, questions });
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
      return commitActive(state, { ...state.activeBrief, questions: list });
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
        return commitActive(state, {
          ...state.activeBrief,
          confirmed: [...state.activeBrief.confirmed, newItem],
        });
      }

      if (action.section === 'unclear') {
        const newItem: UnclearItem = {
          id: makeId('unc'),
          text: `Clarify "${text}"`,
          term: text,
          why: 'Added manually as a point needing client clarification.',
          question: `Could you clarify what you mean by "${text}"?`,
          category,
          edited: true,
        };
        return commitActive(state, {
          ...state.activeBrief,
          unclear: [...state.activeBrief.unclear, newItem],
        });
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
        return commitActive(state, {
          ...state.activeBrief,
          missing: [...state.activeBrief.missing, newItem],
        });
      }

      if (action.section === 'deliverables') {
        const newItem: DeliverableItem = {
          id: makeId('deliv'),
          text,
          done: false,
          source: 'confirmed',
          category,
        };
        return commitActive(state, {
          ...state.activeBrief,
          deliverables: [...state.activeBrief.deliverables, newItem],
        });
      }

      const newQ: QuestionItem = {
        id: makeId('q'),
        text,
        category,
        priority: 'important',
      };
      return commitActive(state, {
        ...state.activeBrief,
        questions: [...state.activeBrief.questions, newQ],
      });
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

      const committed = commitActive(state, nextBrief);
      return {
        ...committed,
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

      return commitActive(state, {
        ...brief,
        confirmed: nextConfirmed,
        unclear: nextUnclear,
        missing: nextMissing,
      });
    }

    case 'RESTORE_UNDO': {
      if (!state.undoSnapshot) return state;
      const restored = state.undoSnapshot.previousBrief;
      return {
        ...state,
        activeBrief: restored,
        history: upsertHistory(state.history, restored),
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
  const history = readStorage<BriefRecord[]>(HISTORY_KEY, []);
  const savedActiveId = readStorage<string | null>(ACTIVE_KEY, null);
  const liveMode = readStorage<boolean>(LIVE_MODE_KEY, false);
  const activeBrief = savedActiveId
    ? history.find((h) => h.id === savedActiveId) ?? history[0] ?? null
    : history[0] ?? null;

  return {
    inputText: activeBrief?.original ?? '',
    activeBrief,
    history,
    liveMode,
    undoSnapshot: null,
  };
}

export function runWithViewTransition(fn: () => void): void {
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const doc = typeof document !== 'undefined' ? (document as Document & {
    startViewTransition?: (cb: () => void) => unknown;
  }) : null;

  if (doc && typeof doc.startViewTransition === 'function' && !reducedMotion) {
    try {
      doc.startViewTransition(fn);
      return;
    } catch {
      // Fallback to direct update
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

  const generate = useCallback((text: string, title?: string, reuseActiveId = false) => {
    runWithViewTransition(() => {
      dispatch({ type: 'GENERATE', text, title, reuseActiveId });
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
