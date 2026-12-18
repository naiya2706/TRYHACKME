import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../engine/analyzer';
import {
  deriveTitle,
  mergeClientReply,
  reducer,
  type BriefRecord,
  type StoreState,
} from './useBriefStore';
import { CLIENT_REPLY_SEPARATOR } from '../engine/types';
import { formatClientConfirmation } from '../lib/replyFormat';

function createBriefRecord(original: string): BriefRecord {
  const analyzed = analyzeRequest(original);
  return {
    ...analyzed,
    id: 'brief-test',
    title: 'Test brief',
    notes: 'Keep existing notes.',
    updatedAt: analyzed.createdAt,
    replySpans: [],
    changeLog: [
      {
        id: 'created',
        time: analyzed.createdAt,
        action: 'created',
        detail: 'Created the brief.',
      },
    ],
  };
}

describe('brief reducer', () => {
  it('merges client confirmations without appending them to the original request', () => {
    const brief = createBriefRecord(
      'Build a 5 page marketing website with a contact form.'
    );
    const [agreedItem, disagreedItem] = brief.confirmed;
    expect(agreedItem).toBeDefined();
    expect(disagreedItem).toBeDefined();
    const confirmation = formatClientConfirmation([
      { id: agreedItem.id, decision: 'agree', note: '' },
      { id: disagreedItem.id, decision: 'disagree', note: 'Please remove this feature.' },
    ]);

    const merged = mergeClientReply(brief, confirmation);

    expect(merged.original).toBe(brief.original);
    expect(merged.confirmed.find((item) => item.id === agreedItem.id))
      .toMatchObject({ clientConfirmationStatus: 'confirmed' });
    expect(merged.confirmed.find((item) => item.id === disagreedItem.id))
      .toMatchObject({
        clientConfirmationStatus: 'conflicting',
        clientNote: 'Please remove this feature.',
      });
    expect(merged.changeLog.at(-1)?.action).toBe('client confirmation merged');
    expect(mergeClientReply(merged, confirmation)).toBe(merged);
  });

  it('resolves a client confirmation conflict through the reducer and records the change', () => {
    const brief = createBriefRecord('Build a website with a contact form.');
    const disagreedItem = brief.confirmed[0];
    const confirmation = formatClientConfirmation([
      { id: disagreedItem.id, decision: 'disagree', note: 'We do not want this.' },
    ]);
    const initial: StoreState = {
      inputText: brief.original,
      activeBrief: brief,
      history: [brief],
      liveMode: false,
      undoSnapshot: null,
    };
    const merged = reducer(initial, { type: 'MERGE_CLIENT_REPLY', reply: confirmation });
    const resolved = reducer(merged, {
      type: 'RESOLVE_CLIENT_CONFIRMATION',
      id: disagreedItem.id,
      resolution: 'remove',
    });

    expect(resolved.activeBrief?.confirmed.some((item) => item.id === disagreedItem.id)).toBe(false);
    expect(resolved.activeBrief?.changeLog.at(-1)?.action).toBe('conflict resolved');
  });

  it('keeps tutorial example briefs out of persisted history', () => {
    const state: StoreState = {
      inputText: '',
      activeBrief: null,
      history: [],
      liveMode: false,
      undoSnapshot: null,
    };

    const generated = reducer(state, {
      type: 'GENERATE',
      text: 'Build a modern website quickly',
      transient: true,
    });

    expect(generated.activeBrief?.transient).toBe(true);
    expect(generated.history).toEqual([]);
  });

  it('keeps longer request titles readable without cutting ordinary first lines short', () => {
    const request = 'i want you to build my resume for job seeking and internship my ctc is 2 lakh/anum';
    expect(deriveTitle(request)).toBe(request);
    expect(deriveTitle('A'.repeat(121))).toBe(`${'A'.repeat(120)}…`);
  });

  it('preserves quote backing when moving, deleting, and undoing a confirmed item', () => {
    const analyzed = analyzeRequest('Build a modern website quickly');
    const record = {
      ...analyzed,
      id: 'brief-test',
      title: 'Test brief',
      notes: '',
      updatedAt: analyzed.createdAt,
      replySpans: [],
      changeLog: [],
    };
    const state: StoreState = {
      inputText: analyzed.original,
      activeBrief: record,
      history: [record],
      liveMode: false,
      undoSnapshot: null,
    };
    const unclear = analyzed.unclear[0];

    const moved = reducer(state, {
      type: 'MOVE_ITEM',
      from: 'unclear',
      to: 'confirmed',
      id: unclear.id,
    });
    expect(moved.activeBrief?.changeLog.at(-1)?.action).toBe('item moved');
    const movedItem = moved.activeBrief!.confirmed.find((item) => item.quote);
    expect(movedItem).toBeDefined();
    expect(analyzed.original.slice(movedItem!.quote!.start, movedItem!.quote!.end)).toBe(
      movedItem!.quote!.text
    );

    const deleted = reducer(moved, {
      type: 'DELETE_ITEM',
      section: 'confirmed',
      id: movedItem!.id,
      label: movedItem!.text,
    });
    expect(deleted.activeBrief?.changeLog.at(-1)?.action).toBe('item deleted');
    expect(deleted.activeBrief!.confirmed.some((item) => item.id === movedItem!.id)).toBe(false);
    expect(deleted.undoSnapshot).not.toBeNull();

    const restored = reducer(deleted, { type: 'RESTORE_UNDO' });
    expect(restored.activeBrief!.confirmed.some((item) => item.id === movedItem!.id)).toBe(true);
    expect(restored.undoSnapshot).toBeNull();
  });

  it('does not move a missing decision into confirmed without an exact quote', () => {
    const analyzed = analyzeRequest('Build a modern website quickly');
    const record = {
      ...analyzed,
      id: 'brief-test',
      title: 'Test brief',
      notes: '',
      updatedAt: analyzed.createdAt,
      replySpans: [],
      changeLog: [],
    };
    const state: StoreState = {
      inputText: analyzed.original,
      activeBrief: record,
      history: [record],
      liveMode: false,
      undoSnapshot: null,
    };

    const unchanged = reducer(state, {
      type: 'MOVE_ITEM',
      from: 'missing',
      to: 'confirmed',
      id: analyzed.missing[0].id,
    });
    expect(unchanged).toBe(state);

    const invalidAddition = reducer(state, {
      type: 'ADD_ITEM',
      section: 'confirmed',
      text: 'An unstated requirement',
    });
    expect(invalidAddition).toBe(state);

    const quotedAddition = reducer(state, {
      type: 'ADD_ITEM',
      section: 'confirmed',
      text: 'website',
    });
    const addedItem = quotedAddition.activeBrief!.confirmed.at(-1)!;
    expect(analyzed.original.slice(addedItem.quote!.start, addedItem.quote!.end)).toBe('website');
  });

  it('merges a reply, resolves missing decisions, and preserves edits and checks', () => {
    const original = 'Build a modern website quickly';
    const record = createBriefRecord(original);
    const editedConfirmed = {
      ...record.confirmed[0],
      text: 'Project type: marketing website',
      edited: true,
    };
    const checkedDeliverables = record.deliverables.map((item) => ({
      ...item,
      done: true,
    }));
    const before: BriefRecord = {
      ...record,
      confirmed: [editedConfirmed],
      deliverables: checkedDeliverables,
    };
    const reply =
      'Need 5 pages, a contact form, deadline by March 20, 2027, budget $4,000. We will provide all copy and images.';

    const after = mergeClientReply(before, reply);
    const replySpan = after.replySpans[0];
    const replyConfirmed = after.confirmed.filter((item) => item.fromClientReply);

    expect(after.original).toBe(`${original}${CLIENT_REPLY_SEPARATOR}${reply}`);
    expect(after.confirmed.find((item) => item.category === 'project_type')?.text).toBe(
      'Project type: marketing website'
    );
    const originalWebsiteDeliverable = before.deliverables.find(
      (item) => item.category === 'project_type'
    );
    expect(
      after.deliverables.find((item) => item.category === 'project_type')?.done
    ).toBe(originalWebsiteDeliverable?.done);
    expect(after.missing.some((item) => item.category === 'pages')).toBe(false);
    expect(after.missing.some((item) => item.category === 'features')).toBe(false);
    expect(after.missing.some((item) => item.category === 'deadline')).toBe(false);
    expect(after.missing.some((item) => item.category === 'budget')).toBe(false);
    expect(after.completeness).toBeGreaterThan(before.completeness);
    expect(after.changeLog.at(-1)).toMatchObject({
      action: 'reply merged',
      beforeScore: before.completeness,
      afterScore: after.completeness,
    });
    expect(replyConfirmed.length).toBeGreaterThan(0);
    for (const item of [...after.confirmed, ...after.unclear]) {
      expect(item.quote).toBeDefined();
      expect(after.original.slice(item.quote!.start, item.quote!.end)).toBe(item.quote!.text);
    }
    expect(replyConfirmed.every((item) => item.quote!.start >= replySpan.start)).toBe(true);
    expect(after.notes).toBe(before.notes);
  });

  it('keeps deliverable IDs unique when later replies add items in the same category', () => {
    const first = mergeClientReply(
      createBriefRecord('Build a modern website quickly'),
      'Need 5 pages and a contact form.'
    );
    const checkedId = first.deliverables[0].id;
    const checked = {
      ...first,
      deliverables: first.deliverables.map((item) =>
        item.id === checkedId ? { ...item, done: true } : item
      ),
    };

    const after = mergeClientReply(checked, 'Also include a FAQ page.');
    const ids = after.deliverables.map((item) => item.id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(after.deliverables.find((item) => item.id === checkedId)?.done).toBe(true);
  });

  it('maps free-text client replies to stable questions and stores exact answer quotes', () => {
    const before = createBriefRecord('Build a website');
    const question = before.questions.find((item) => item.category === 'pages')!;
    const after = mergeClientReply(before, 'Need 5 pages.');
    const answered = after.questions.find((item) => item.id === question.id);

    expect(answered?.status).toBe('answered');
    expect(answered?.answerQuote?.text).toBe('5 pages');
    expect(after.questions.some((item) => item.id === question.id)).toBe(true);
    expect(after.original.slice(answered!.answerQuote!.start, answered!.answerQuote!.end)).toBe(
      answered!.answerQuote!.text
    );
  });

  it('maps a structured reply to the stable question id', () => {
    const before = createBriefRecord('Build a website');
    const question = before.questions.find((item) => item.category === 'budget')!;
    const reply = `${question.id}: Budget $4,000`;
    const after = mergeClientReply(before, reply);
    const answered = after.questions.find((item) => item.id === question.id);

    expect(answered?.status).toBe('answered');
    expect(answered?.answerQuote?.text).toBe('Budget $4,000');
    expect(after.original.slice(answered!.answerQuote!.start, answered!.answerQuote!.end)).toBe(
      answered!.answerQuote!.text
    );
  });

  it('maps BriefReady reply format answers to stable question ids', () => {
    const before = createBriefRecord('Build a modern website quickly');
    const question = before.questions.find((item) => item.category === 'pages')!;
    const reply = `[BRIEFREADY-REPLY v1]\nQ1: Home, About, and Contact\n-- Stable question ids --\nQ1_ID: ${question.id}`;
    const after = mergeClientReply(before, reply);
    const answered = after.questions.find((item) => item.id === question.id);

    expect(answered?.status).toBe('answered');
    expect(answered?.answerQuote?.text).toBe('Home, About, and Contact');
  });

  it('does not mark an unrelated unclear phrase answered by another feature in its category', () => {
    const before = createBriefRecord('Build a simple website.');
    const unclearQuestion = before.questions.find((item) => item.id.startsWith('q-unclear-'))!;
    const after = mergeClientReply(before, 'Need login.');

    expect(after.questions.find((item) => item.id === unclearQuestion.id)?.status).toBe('open');
  });

  it('tracks conflicting page, deadline, budget, and platform values without overwriting either quote', () => {
    const original =
      'Build a website with 5 pages in React, launch by March 20, 2027, budget $4,000.';
    const before = createBriefRecord(original);
    const reply =
      'Use 6 pages in Next.js, launch by April 15, 2027, budget $5,000.';
    const after = mergeClientReply(before, reply);

    expect(after.conflicts.map((item) => item.category)).toEqual(
      expect.arrayContaining(['pages', 'deadline', 'budget', 'platform'])
    );
    expect(after.completeness).toBeLessThan(before.completeness);
    for (const conflict of after.conflicts) {
      expect(after.original.slice(conflict.oldQuote.start, conflict.oldQuote.end)).toBe(
        conflict.oldQuote.text
      );
      expect(after.original.slice(conflict.newQuote.start, conflict.newQuote.end)).toBe(
        conflict.newQuote.text
      );
      expect(conflict.status).toBe('conflicting');
    }
    expect(after.questions.some((question) => question.status === 'conflicting')).toBe(true);
  });

  it.each([
    ['keep-old', 'March 20, 2027'],
    ['use-new', 'April 15, 2027'],
  ] as const)('logs conflict resolution "%s" and retains the selected value', (resolution, selectedDate) => {
    const before = createBriefRecord('Launch by March 20, 2027.');
    const merged = mergeClientReply(before, 'Launch by April 15, 2027.');
    const conflict = merged.conflicts.find((item) => item.category === 'deadline')!;
    const state: StoreState = {
      inputText: merged.original,
      activeBrief: merged,
      history: [merged],
      liveMode: false,
      undoSnapshot: null,
    };

    const resolved = reducer(state, {
      type: 'RESOLVE_CONFLICT',
      id: conflict.id,
      resolution,
    });

    expect(resolved.activeBrief?.conflicts.find((item) => item.id === conflict.id)?.status).toBe(
      resolution
    );
    expect(resolved.activeBrief?.confirmed.some((item) => item.quote?.text.includes(selectedDate))).toBe(
      true
    );
    expect(resolved.activeBrief?.changeLog.at(-1)).toMatchObject({
      action: 'conflict resolved',
    });
  });

  it('marks a conflict to be confirmed without treating either value as accepted', () => {
    const before = createBriefRecord('Launch by March 20, 2027.');
    const merged = mergeClientReply(before, 'Launch by April 15, 2027.');
    const conflict = merged.conflicts.find((item) => item.category === 'deadline')!;
    const state: StoreState = {
      inputText: merged.original,
      activeBrief: merged,
      history: [merged],
      liveMode: false,
      undoSnapshot: null,
    };

    const resolved = reducer(state, {
      type: 'RESOLVE_CONFLICT',
      id: conflict.id,
      resolution: 'to-be-confirmed',
    });

    expect(resolved.activeBrief?.confirmed.some((item) => item.category === 'deadline')).toBe(false);
    expect(resolved.activeBrief?.questions.find((item) => item.category === 'deadline')?.status).toBe(
      'open'
    );
    expect(resolved.activeBrief?.completeness).toBeLessThan(merged.completeness);
  });

  it('makes merging an identical reply idempotent and keeps quotes exact over multiple replies', () => {
    const first = mergeClientReply(createBriefRecord('Build a website'), 'Need 5 pages.');
    expect(mergeClientReply(first, 'Need 5 pages.')).toBe(first);
    const second = mergeClientReply(first, 'Use React and launch by March 20, 2027.');
    const third = mergeClientReply(second, 'Budget $4,000.');

    expect(third.replySpans).toHaveLength(3);
    for (const item of [...third.confirmed, ...third.unclear]) {
      expect(item.quote).toBeDefined();
      expect(third.original.slice(item.quote!.start, item.quote!.end)).toBe(item.quote!.text);
    }
    for (const conflict of third.conflicts) {
      expect(third.original.slice(conflict.oldQuote.start, conflict.oldQuote.end)).toBe(
        conflict.oldQuote.text
      );
      expect(third.original.slice(conflict.newQuote.start, conflict.newQuote.end)).toBe(
        conflict.newQuote.text
      );
    }
  });

  it('records creation and reducer-level client-reply merge changes', () => {
    const emptyState: StoreState = {
      inputText: '',
      activeBrief: null,
      history: [],
      liveMode: false,
      undoSnapshot: null,
    };
    const created = reducer(emptyState, {
      type: 'GENERATE',
      text: 'Build a website',
    });
    expect(created.activeBrief?.changeLog[0].action).toBe('created');

    const merged = reducer(created, {
      type: 'MERGE_CLIENT_REPLY',
      reply: 'Need 5 pages.',
    });
    expect(merged.inputText).toContain(`${CLIENT_REPLY_SEPARATOR}Need 5 pages.`);
    expect(merged.activeBrief?.changeLog.at(-1)?.action).toBe('reply merged');
    expect(merged.history[0].replySpans).toHaveLength(1);
  });

  it('requires source quotes when manually adding unclear wording', () => {
    const record = createBriefRecord('Build a modern website');
    const state: StoreState = {
      inputText: record.original,
      activeBrief: record,
      history: [record],
      liveMode: false,
      undoSnapshot: null,
    };
    const unchanged = reducer(state, {
      type: 'ADD_ITEM',
      section: 'unclear',
      text: 'invented adjective',
    });
    expect(unchanged).toBe(state);

    const added = reducer(state, {
      type: 'ADD_ITEM',
      section: 'unclear',
      text: 'modern',
    });
    const newItem = added.activeBrief!.unclear.at(-1)!;
    expect(record.original.slice(newItem.quote!.start, newItem.quote!.end)).toBe('modern');
  });

  it('records item edits and question reordering', () => {
    const record = createBriefRecord('Build a modern website quickly');
    const state: StoreState = {
      inputText: record.original,
      activeBrief: record,
      history: [record],
      liveMode: false,
      undoSnapshot: null,
    };
    const edited = reducer(state, {
      type: 'EDIT_CONFIRMED',
      id: record.confirmed[0].id,
      text: 'Project type: marketing website',
    });
    expect(edited.activeBrief?.changeLog.at(-1)?.action).toBe('item edited');

    const reordered = reducer(edited, {
      type: 'REORDER_QUESTION',
      fromIndex: 0,
      toIndex: 1,
    });
    expect(reordered.activeBrief?.changeLog.at(-1)?.action).toBe('question reordered');
  });

  it('appends multiple replies with independent exact quote spans', () => {
    const first = mergeClientReply(createBriefRecord('Build a website'), 'Need 5 pages.');
    const second = mergeClientReply(first, 'Launch by Friday.');

    expect(second.replySpans).toHaveLength(2);
    expect(second.original).toBe(
      `Build a website${CLIENT_REPLY_SEPARATOR}Need 5 pages.${CLIENT_REPLY_SEPARATOR}Launch by Friday.`
    );
    for (const span of second.replySpans) {
      expect(second.original.slice(span.start, span.end)).toBe(span.text);
    }
    for (const item of [...second.confirmed, ...second.unclear]) {
      expect(second.original.slice(item.quote!.start, item.quote!.end)).toBe(item.quote!.text);
    }
    expect(second.changeLog.filter((entry) => entry.action === 'reply merged')).toHaveLength(2);
  });
});
