import {
  CATEGORY_LIST,
  CATEGORY_MAP,
  CONFIRMED_RULES,
  EXPLICIT_DEVICE_PATTERN,
  type ConfirmedRule,
} from './categories';
import { UNCLEAR_LEXICON } from './lexicons';
import { buildQuestions } from './questions';
import type {
  Brief,
  Category,
  DeliverableItem,
  Item,
  MissingItem,
  Span,
  UnclearItem,
} from './types';

export type SentenceSlice = {
  start: number;
  end: number;
  text: string;
};

/**
 * Splits raw text into sentences/clauses while preserving exact character offsets
 * relative to the original string.
 */
export function splitSentencesWithOffsets(input: string): SentenceSlice[] {
  const slices: SentenceSlice[] = [];
  if (!input) return slices;

  const regex = /[^\n.!?]+(?:[.!?]+|$)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    const raw = match[0];
    const trimmedLeft = raw.replace(/^\s+/, '');
    const leadingSpaces = raw.length - trimmedLeft.length;
    const trimmed = trimmedLeft.replace(/\s+$/, '');
    if (trimmed.length === 0) continue;

    const start = match.index + leadingSpaces;
    const end = start + trimmed.length;
    slices.push({
      start,
      end,
      text: input.slice(start, end),
    });
  }

  return slices;
}

function spansOverlap(a: Span, b: Span): boolean {
  return a.start < b.end && b.start < a.end;
}

function makeFreshRegex(pattern: RegExp): RegExp {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  return new RegExp(pattern.source, flags);
}

export function analyzeRequest(rawInput: string): Brief {
  const original = rawInput ?? '';
  const createdAt = new Date().toISOString();

  if (original.trim().length === 0) {
    return {
      original,
      confirmed: [],
      unclear: [],
      missing: [],
      deliverables: [],
      questions: [],
      completeness: 0,
      createdAt,
    };
  }

  // Ensure sentence splitter runs cleanly (useful for clause-level context)
  splitSentencesWithOffsets(original);

  // 1. Detect CONFIRMED items strictly from explicit matches in the original text.
  // Never invent or infer anything without an exact character Span.
  type CandidateConfirmed = {
    category: Category;
    text: string;
    deliverable?: string;
    quote: Span;
    priority: number;
  };

  const candidates: CandidateConfirmed[] = [];

  for (const rule of CONFIRMED_RULES as ConfirmedRule[]) {
    const regex = makeFreshRegex(rule.pattern);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(original)) !== null) {
      if (match[0].length === 0) {
        regex.lastIndex += 1;
        continue;
      }

      // If matching a bare month/date or relative deadline, compute exact span
      const start = match.index;
      const end = start + match[0].length;
      const exactText = original.slice(start, end);

      if (!exactText) continue;

      candidates.push({
        category: rule.category,
        text: rule.format(match),
        deliverable: rule.deliverable ? rule.deliverable(match) : undefined,
        quote: {
          start,
          end,
          text: exactText,
        },
        priority: rule.priority ?? 5,
      });
    }
  }

  // Sort candidates by priority descending, then span length descending, then start ascending
  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = b.quote.text.length - a.quote.text.length;
    if (lenDiff !== 0) return lenDiff;
    return a.quote.start - b.quote.start;
  });

  const acceptedCandidates: CandidateConfirmed[] = [];
  const seenConfirmedNormalized = new Set<string>();

  for (const cand of candidates) {
    // Avoid overlapping spans within confirmed items (e.g., "e-commerce website" vs "website",
    // or "by 20 March" vs "20 March", or "contact form" vs "contact").
    const overlapsExisting = acceptedCandidates.some((existing) =>
      spansOverlap(existing.quote, cand.quote)
    );
    if (overlapsExisting) continue;

    // For project_type, keep only distinct non-duplicate project types (or primary one if generic "blog" after website)
    const normKey = `${cand.category}::${cand.text.toLowerCase()}`;
    if (seenConfirmedNormalized.has(normKey)) continue;
    seenConfirmedNormalized.add(normKey);

    acceptedCandidates.push(cand);
  }

  // Re-sort accepted confirmed items by appearance order in original text
  acceptedCandidates.sort((a, b) => a.quote.start - b.quote.start);

  const confirmed: Item[] = acceptedCandidates.map((cand, idx) => ({
    id: `conf-${idx + 1}-${cand.category}`,
    text: cand.text,
    quote: cand.quote,
    category: cand.category,
  }));

  const confirmedCategories = new Set<Category>(confirmed.map((c) => c.category));

  // Check whether explicit devices were mentioned (for conditional "responsive" rule)
  const hasExplicitDevices =
    confirmedCategories.has('devices') ||
    makeFreshRegex(EXPLICIT_DEVICE_PATTERN).test(original);

  // 2. Detect UNCLEAR wording with exact character spans
  const unclearMatches: Array<UnclearItem & { _spanLen: number }> = [];

  for (const entry of UNCLEAR_LEXICON) {
    if (entry.onlyIfNoExplicitDevices && hasExplicitDevices) {
      continue;
    }

    const regex = makeFreshRegex(entry.pattern);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(original)) !== null) {
      if (match[0].length === 0) {
        regex.lastIndex += 1;
        continue;
      }

      const start = match.index;
      const end = start + match[0].length;
      const exactText = original.slice(start, end);
      const quote: Span = { start, end, text: exactText };

      // Skip if this exact span is already inside a confirmed span
      // (unless it's a legitimate unclear phrase that shouldn't have been confirmed)
      const insideConfirmed = confirmed.some(
        (c) => c.quote && spansOverlap(c.quote, quote)
      );
      if (insideConfirmed) continue;

      unclearMatches.push({
        id: `unc-${entry.key}-${start}`,
        text: `Clarify "${exactText}"`,
        term: exactText,
        why: entry.why,
        question: entry.question,
        category: entry.category,
        quote,
        _spanLen: exactText.length,
      });
    }
  }

  // Dedupe overlapping unclear spans (prefer longer phrase, e.g., "user-friendly" or "like Amazon")
  unclearMatches.sort((a, b) => {
    if (b._spanLen !== a._spanLen) return b._spanLen - a._spanLen;
    return (a.quote?.start ?? 0) - (b.quote?.start ?? 0);
  });

  const unclear: UnclearItem[] = [];
  for (const cand of unclearMatches) {
    if (!cand.quote) continue;
    const overlaps = unclear.some(
      (existing) => existing.quote && spansOverlap(existing.quote, cand.quote!)
    );
    if (overlaps) continue;
    const { _spanLen: _, ...cleanItem } = cand;
    unclear.push(cleanItem);
  }

  unclear.sort((a, b) => (a.quote?.start ?? 0) - (b.quote?.start ?? 0));

  // 3. Detect MISSING decisions for every category with NO confirmed match
  const missing: MissingItem[] = CATEGORY_LIST.filter(
    (meta) => !confirmedCategories.has(meta.id)
  )
    .sort((a, b) => {
      const rank = { critical: 0, important: 1, nice: 2 };
      return rank[a.priority] - rank[b.priority];
    })
    .map((meta) => ({
      id: `miss-${meta.id}`,
      text: meta.missingSummary,
      category: meta.id,
      priority: meta.priority,
      question: meta.missingQuestion,
    }));

  // 4. Build DELIVERABLES from confirmed items + pending placeholders for missing critical/important scope
  const deliverables: DeliverableItem[] = [];
  const seenDeliverables = new Set<string>();

  for (const cand of acceptedCandidates) {
    if (!cand.deliverable) continue;
    const key = cand.deliverable.toLowerCase();
    if (seenDeliverables.has(key)) continue;
    seenDeliverables.add(key);
    deliverables.push({
      id: `deliv-conf-${deliverables.length + 1}`,
      text: cand.deliverable,
      done: false,
      source: 'confirmed',
      category: cand.category,
    });
  }

  for (const miss of missing) {
    if (miss.priority === 'nice') continue;
    const meta = CATEGORY_MAP[miss.category];
    deliverables.push({
      id: `deliv-pend-${miss.category}`,
      text: meta.pendingDeliverable,
      done: false,
      source: 'pending',
      category: miss.category,
    });
  }

  // 5. Merge + dedupe + sort QUESTIONS
  const questions = buildQuestions(unclear, missing);

  // 6. Compute COMPLETENESS SCORE (0-100)
  // Weighted percentage of confirmed categories minus a small penalty per unclear term.
  const totalWeight = CATEGORY_LIST.reduce((sum, c) => sum + c.weight, 0);
  const confirmedWeight = CATEGORY_LIST.reduce(
    (sum, c) => (confirmedCategories.has(c.id) ? sum + c.weight : sum),
    0
  );
  const rawPercent = (confirmedWeight / totalWeight) * 100;
  const unclearPenalty = Math.min(24, unclear.length * 3);
  const completeness = Math.max(0, Math.min(100, Math.round(rawPercent - unclearPenalty)));

  return {
    original,
    confirmed,
    unclear,
    missing,
    deliverables,
    questions,
    completeness,
    createdAt,
  };
}
