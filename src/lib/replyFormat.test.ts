import { describe, expect, it } from 'vitest';
import {
  formatClientConfirmation,
  formatReplyAnswers,
  parseClientConfirmation,
  parseReplyFormat,
} from './replyFormat';

describe('structured client reply format', () => {
  it('formats and parses stable question answers', () => {
    const questions = [
      { id: 'q-missing-pages', text: 'Which pages are needed?' },
      { id: 'q-missing-budget', text: 'What is the budget?' },
    ];
    const reply = formatReplyAnswers(questions, {
      'q-missing-pages': 'Home, About, and Contact',
      'q-missing-budget': '$4,000',
    });

    expect(reply.startsWith('[BRIEFREADY-REPLY v1]')).toBe(true);
    expect(reply).toContain('Q1: Home, About, and Contact');
    expect(parseReplyFormat(reply)).toEqual([
      { number: 1, stableId: 'q-missing-pages', answer: 'Home, About, and Contact' },
      { number: 2, stableId: 'q-missing-budget', answer: '$4,000' },
    ]);
  });

  it('supports bracketed stable ids', () => {
    const parsed = parseReplyFormat(
      '[BRIEFREADY-REPLY v1]\nQ1 [q-missing-deadline]: March 20, 2027'
    );
    expect(parsed[0]).toEqual({
      number: 1,
      stableId: 'q-missing-deadline',
      answer: 'March 20, 2027',
    });
  });

  it('ignores plain text that is not a BriefReady reply', () => {
    expect(parseReplyFormat('Need 5 pages and a contact form.')).toEqual([]);
  });

  it('formats and validates versioned client confirmations', () => {
    const responses = [
      { id: 'item-pages', decision: 'agree' as const, note: '' },
      { id: 'item-contact', decision: 'disagree' as const, note: 'Please remove it.' },
    ];
    const text = formatClientConfirmation(responses);

    expect(text.startsWith('[BRIEFREADY-CONFIRM v1]')).toBe(true);
    expect(parseClientConfirmation(text)).toEqual(responses);
    expect(parseClientConfirmation('A normal client reply')).toBeNull();
    expect(() => parseClientConfirmation('[BRIEFREADY-CONFIRM v1]\n{bad json}')).toThrow(
      /malformed/i
    );
  });
});
