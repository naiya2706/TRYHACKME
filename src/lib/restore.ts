import type {
  Item,
  QuestionItem,
  Span,
} from '../engine/types';
import type { BriefRecord } from '../hooks/useBriefStore';

export type BriefBackup = {
  schemaVersion: 1;
  brief: BriefRecord;
};

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isSpan(value: unknown): value is Span {
  if (!value || typeof value !== 'object') return false;
  const span = value as Record<string, unknown>;
  return (
    typeof span.start === 'number' &&
    typeof span.end === 'number' &&
    isString(span.text)
  );
}

function isItem(value: unknown): value is Item {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return isString(item.id) && isString(item.text) && isString(item.category);
}

function isQuestion(value: unknown): value is QuestionItem {
  return (
    isItem(value) &&
    ['open', 'answered', 'conflicting'].includes(
      String((value as Record<string, unknown>).status)
    )
  );
}

export function validateBriefBackup(value: unknown): BriefBackup {
  if (!value || typeof value !== 'object') {
    throw new Error('This backup is not valid JSON object data.');
  }
  const backup = value as Record<string, unknown>;
  if (backup.schemaVersion !== 1) {
    throw new Error('This backup uses an unsupported or missing schema version.');
  }
  const brief = backup.brief && typeof backup.brief === 'object' ? backup.brief : backup;
  const record = brief as Record<string, unknown>;
  const requiredArrays = [
    'confirmed',
    'unclear',
    'missing',
    'deliverables',
    'questions',
    'outOfScope',
    'conflicts',
    'replySpans',
    'changeLog',
  ];
  if (
    !isString(record.original) ||
    !isString(record.id) ||
    !isString(record.title) ||
    typeof record.completeness !== 'number'
  ) {
    throw new Error('Required brief fields are missing or have the wrong type.');
  }
  if (requiredArrays.some((key) => !Array.isArray(record[key]))) {
    throw new Error('The backup has incomplete or invalid brief sections.');
  }
  if (
    !(record.confirmed as unknown[]).every(isItem) ||
    !(record.unclear as unknown[]).every(isItem) ||
    !(record.missing as unknown[]).every(isItem) ||
    !(record.deliverables as unknown[]).every(
      (item) =>
        !!item &&
        typeof item === 'object' &&
        isString((item as Record<string, unknown>).id) &&
        isString((item as Record<string, unknown>).text)
    ) ||
    !(record.questions as unknown[]).every(isQuestion) ||
    !(record.outOfScope as unknown[]).every(
      (item) => isItem(item) && isSpan((item as Record<string, unknown>).quote)
    ) ||
    !(record.conflicts as unknown[]).every(
      (item) =>
        !!item &&
        typeof item === 'object' &&
        isSpan((item as Record<string, unknown>).oldQuote) &&
        isSpan((item as Record<string, unknown>).newQuote)
    ) ||
    !(record.replySpans as unknown[]).every(isSpan)
  ) {
    throw new Error('One or more brief items failed schema validation.');
  }

  for (const item of [...(record.confirmed as unknown[]), ...(record.unclear as unknown[])]) {
    const quote = (item as Record<string, unknown>).quote;
    if (
      quote !== undefined &&
      (!isSpan(quote) ||
        quote.start < 0 ||
        quote.end > (record.original as string).length ||
        (record.original as string).slice(quote.start, quote.end) !== quote.text)
    ) {
      throw new Error('A confirmed or unclear item does not match the exact source text.');
    }
  }

  return { schemaVersion: 1, brief: brief as unknown as BriefRecord };
}

export function serializeBriefBackup(brief: BriefRecord): string {
  const backup: BriefBackup = { schemaVersion: 1, brief };
  return JSON.stringify(backup, null, 2);
}
