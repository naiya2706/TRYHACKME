import { describe, expect, it, vi } from 'vitest';
import {
  decodeConfirmationPayload,
  decodeSharePayload,
  encodeConfirmationPayload,
  encodeSharePayload,
} from './shareLinks';

describe('share question links', () => {
  it('round-trips title and question ids without source text', () => {
    const questions = [
      { id: 'q-missing-pages', text: 'Which pages are needed?', priority: 'critical' as const },
      { id: 'q-missing-budget', text: 'What is the budget?', priority: 'important' as const },
    ];
    const encoded = encodeSharePayload('Bakery website', questions);
    const decoded = decodeSharePayload(encoded);

    expect(decoded.title).toBe('Bakery website');
    expect(decoded.questions).toEqual(questions);
  });

  it('rejects malformed and oversized links', () => {
    expect(() => decodeSharePayload('not-valid***')).toThrow(/malformed|could not/i);
    expect(() => decodeSharePayload('x'.repeat(12_001))).toThrow(/too long/i);
  });

  it('rejects invalid and expired payloads', () => {
    const encoded = encodeSharePayload('Brief', [
      { id: 'q1', text: 'Question?', priority: 'clarify' },
    ]);
    const binary = encoded.replace(/-/g, '+').replace(/_/g, '/');
    expect(() => decodeSharePayload(`${binary.slice(0, 4)}*${binary.slice(5)}`)).toThrow();
  });

  it('shares only confirmed item text with a bounded confirmation payload', () => {
    const items = [
      { id: 'confirmed-pages', text: '5 pages' },
      { id: 'confirmed-contact', text: 'A contact form' },
    ];
    const encoded = encodeConfirmationPayload('Bakery website', items);
    const decoded = decodeConfirmationPayload(encoded);

    expect(decoded.title).toBe('Bakery website');
    expect(decoded.items).toEqual(items);
    expect(Object.keys(decoded).sort()).toEqual(['exp', 'items', 'title', 'v']);
    expect(() => encodeConfirmationPayload('Brief', [
      { id: 'duplicate', text: 'First item' },
      { id: 'duplicate', text: 'Second item' },
    ])).toThrow(/invalid/i);
  });

  it('rejects malformed, oversized, and expired confirmation links', () => {
    expect(() => decodeConfirmationPayload('not-valid***')).toThrow(/malformed|could not/i);
    expect(() => decodeConfirmationPayload('x'.repeat(12_001))).toThrow(/too long/i);
    expect(() => encodeConfirmationPayload('Brief', [
      { id: 'too-long', text: 'x'.repeat(2_001) },
    ])).toThrow(/invalid/i);
  });

  it('uses the same 30-day expiry as question links', () => {
    vi.useFakeTimers();
    try {
      const createdAt = new Date('2026-01-01T00:00:00.000Z');
      vi.setSystemTime(createdAt);
      const questionLink = encodeSharePayload('Brief', [
        { id: 'q1', text: 'Question?', priority: 'critical' },
      ]);
      const confirmationLink = encodeConfirmationPayload('Brief', [
        { id: 'item1', text: 'Website' },
      ]);
      const questionPayload = decodeSharePayload(questionLink);
      const confirmationPayload = decodeConfirmationPayload(confirmationLink);

      expect(confirmationPayload.exp).toBe(questionPayload.exp);
      expect(confirmationPayload.exp).toBe(createdAt.getTime() + 30 * 24 * 60 * 60 * 1000);
      vi.setSystemTime(new Date('2026-02-02T00:00:00.000Z'));
      expect(() => decodeConfirmationPayload(confirmationLink)).toThrow(/expired/i);
    } finally {
      vi.useRealTimers();
    }
  });
});
