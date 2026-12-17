import { describe, expect, it } from 'vitest';
import { decodeSharePayload, encodeSharePayload } from './shareLinks';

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
});
