import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../engine/analyzer';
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
  });
});
