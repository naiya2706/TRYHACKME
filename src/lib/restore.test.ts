import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../engine/analyzer';
import type { BriefRecord } from '../hooks/useBriefStore';
import { serializeBriefBackup, validateBriefBackup } from './restore';

function makeBrief(): BriefRecord {
  const analyzed = analyzeRequest('Build a modern website quickly');
  return {
    ...analyzed,
    id: 'brief-test',
    title: 'Test website',
    notes: 'Keep this note.',
    updatedAt: analyzed.createdAt,
    replySpans: [],
    changeLog: [],
  };
}

describe('BriefReady backup validation', () => {
  it('round-trips a versioned backup', () => {
    const brief = makeBrief();
    const backup = serializeBriefBackup(brief);
    const restored = validateBriefBackup(JSON.parse(backup));
    expect(restored.schemaVersion).toBe(1);
    expect(restored.brief.title).toBe('Test website');
    expect(restored.brief.notes).toBe('Keep this note.');
  });

  it('accepts the flat JSON export and rejects unsupported versions', () => {
    const flat = {
      schemaVersion: 1,
      ...makeBrief(),
    };
    expect(validateBriefBackup(flat).brief.original).toBe('Build a modern website quickly');
    expect(() => validateBriefBackup({ ...flat, schemaVersion: 99 })).toThrow(/unsupported/i);
  });

  it('rejects invalid source-backed quotes and malformed files', () => {
    const invalid = {
      schemaVersion: 1,
      ...makeBrief(),
      confirmed: [
        {
          id: 'conf-invalid',
          text: 'Invented',
          category: 'project_type',
          quote: { start: 0, end: 7, text: 'Build X' },
        },
      ],
    };
    expect(() => validateBriefBackup(invalid)).toThrow(/source text/i);
    expect(() => validateBriefBackup(null)).toThrow(/valid JSON object/i);
  });
});
