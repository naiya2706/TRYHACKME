import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../engine/analyzer';
import { deriveTitle, reducer, type StoreState } from './useBriefStore';

describe('brief reducer', () => {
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
});
