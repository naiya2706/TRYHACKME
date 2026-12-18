import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../engine/analyzer';
import { CLIENT_REPLY_SEPARATOR } from '../engine/types';
import {
  toClientEmail,
  toJson,
  toMarkdown,
  toPlainText,
} from './exporters';

const brief = {
  ...analyzeRequest('Build a modern website quickly'),
  title: 'Edited Website Brief',
  notes: 'Confirm the image license with the client.',
  confirmed: analyzeRequest('Build a modern website quickly').confirmed.map((item) => ({
    ...item,
    text: 'Project type: marketing website',
    edited: true,
  })),
};

describe('brief exporters', () => {
  it('exports edited items, exact quotes, and notes in Markdown', () => {
    const markdown = toMarkdown(brief);

    expect(markdown).toContain('# Edited Website Brief');
    expect(markdown).toContain('Project type: marketing website — _"website"_ *(edited)*');
    expect(markdown).toContain('## Notes\n\nConfirm the image license with the client.');
  });

  it('exports edited items and notes in plain text', () => {
    const plainText = toPlainText(brief);

    expect(plainText).toContain('EDITED WEBSITE BRIEF');
    expect(plainText).toContain('Project type: marketing website ("website")');
    expect(plainText).toContain('NOTES\nConfirm the image license with the client.');
  });

  it('uses the exact confirmation wording for pending checklist items', () => {
    const pending = {
      ...brief,
      deliverables: [
        {
          ...brief.deliverables[0],
          text: 'Design system - To be confirmed',
          source: 'pending' as const,
        },
      ],
    };

    expect(toMarkdown(pending)).toContain(
      '- [ ] Design system - To be confirmed'
    );
    expect(toMarkdown(pending)).not.toContain('pending confirmation');
    expect(toPlainText(pending)).toContain(
      '[ ] Design system - To be confirmed'
    );
    expect(toPlainText(pending)).not.toContain('pending confirmation');
  });

  it('creates a client email with all current questions', () => {
    const email = toClientEmail(brief);

    expect(email).toContain('Subject: Quick clarifying questions for Edited Website Brief');
    expect(email).toContain(brief.questions[0].text);
    expect(email).toContain('Best regards,');
  });

  it('serializes edited items, source quotes, and notes as JSON', () => {
    const json = JSON.parse(toJson(brief));

    expect(json.title).toBe('Edited Website Brief');
    expect(json.notes).toBe('Confirm the image license with the client.');
    expect(json.confirmed[0]).toMatchObject({
      text: 'Project type: marketing website',
      edited: true,
      quote: { text: 'website' },
    });
    expect(json.schemaVersion).toBe(1);
  });

  it('exports the change log and reply-source metadata in Markdown and JSON', () => {
    const updatedBrief = {
      ...brief,
      confirmed: brief.confirmed.map((item) => ({
        ...item,
        fromClientReply: true,
      })),
      changeLog: [
        {
          id: 'change-reply',
          time: '2026-12-12T10:00:00.000Z',
          action: 'reply merged' as const,
          detail: 'Merged a client reply.',
          beforeScore: 22,
          afterScore: 58,
        },
      ],
      replySpans: [{ start: 5, end: 15, text: 'reply text' }],
    };

    const markdown = toMarkdown(updatedBrief);
    const json = JSON.parse(toJson(updatedBrief));

    expect(markdown).toContain('## Change log');
    expect(markdown).toContain('reply merged (22% → 58%)');
    expect(markdown).toContain('From client reply');
    expect(json.changeLog).toEqual(updatedBrief.changeLog);
    expect(json.replySpans).toEqual(updatedBrief.replySpans);
    expect(json.confirmed[0].fromClientReply).toBe(true);
  });

  it('exports exact exclusions, question statuses, and both sides of conflicts', () => {
    const request = 'We do not need a contact form. Launch by March 20, 2027.';
    const original = `${request}${CLIENT_REPLY_SEPARATOR}Launch by April 15, 2027.`;
    const analyzed = analyzeRequest(original);
    const oldQuote = analyzed.confirmed.find((item) => item.quote?.text.includes('March'))!.quote!;
    const newQuote = analyzed.confirmed.find((item) => item.quote?.text.includes('April'))!.quote!;
    const exportBrief = {
      ...analyzed,
      conflicts: [
        {
          id: 'conf-deadline-test',
          category: 'deadline' as const,
          oldQuote,
          newQuote,
          oldValue: 'march 20, 2027',
          newValue: 'april 15, 2027',
          status: 'conflicting' as const,
        },
      ],
    };

    const markdown = toMarkdown(exportBrief);
    const plainText = toPlainText(exportBrief);

    expect(markdown).toContain('## Out of Scope (Client Said No) (1)');
    expect(markdown).toContain('We do not need a contact form');
    expect(markdown).toContain('**deadline** (conflicting)');
    expect(markdown).toContain('by March 20, 2027');
    expect(markdown).toContain('by April 15, 2027');
    expect(plainText).toContain('OUT OF SCOPE (1)');
    expect(plainText).toContain('CONFLICTS');
  });
});
