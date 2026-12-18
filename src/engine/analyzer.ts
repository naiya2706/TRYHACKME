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
  OutOfScopeItem,
  Span,
  UnclearItem,
} from './types';

export type SentenceSlice = {
  start: number;
  end: number;
  text: string;
};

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

const OUT_OF_SCOPE_TARGETS =
  '(?:contact\\s+forms?|payment\\s+(?:gateways?|processing)|log[- ]?in|log[- ]?out|sign[- ]?up|authentication|auth|user\\s+accounts?|payments?|checkout|shopping\\s+carts?|search(?:\\s+(?:bar|functionality))?|blogs?|dashboards?|admin\\s+panels?|notifications?|push\\s+notifications?|booking\\s+(?:systems?|forms?)|newsletters?|galleries|CMS|home\\s+pages?|about\\s+pages?|pricing\\s+pages?|FAQ\\s+pages?|\\d+\\s+pages?)';
const OUT_OF_SCOPE_TARGET_LIST =
  `${OUT_OF_SCOPE_TARGETS}(?:\\s*(?:,|and|or|&)\\s+(?:(?:a|an|the|any)\\s+)?${OUT_OF_SCOPE_TARGETS})*`;

const OUT_OF_SCOPE_PATTERNS: Array<{ pattern: RegExp; category: Category }> = [
  {
    pattern: new RegExp(
      `\\b(?:(?:we|i|they|the client)\\s+)?(?:do\\s+not|don't|dont)\\s+(?:need|want|require)\\s+(?:(?:a|an|the|any)\\s+)?${OUT_OF_SCOPE_TARGET_LIST}\\b`,
      'gi'
    ),
    category: 'features',
  },
  {
    pattern: new RegExp(
      `\\b(?:no|without|except)\\s+(?:(?:a|an|the|any)\\s+)?${OUT_OF_SCOPE_TARGET_LIST}\\b`,
      'gi'
    ),
    category: 'features',
  },
  {
    pattern: new RegExp(
      `\\b${OUT_OF_SCOPE_TARGET_LIST}\\s+(?:is|are)\\s+not\\s+(?:required|needed|wanted)\\b`,
      'gi'
    ),
    category: 'features',
  },
];

const HINGLISH_NEGATION_PATTERN =
  /\b(?:nahi\s+chahiye|nahin\s+chahiye|nahi\s+chahie|mat\s+banao|zaroorat\s+nahi|bina\s+.{1,60}?\s+ke)\b/i;

function splitHinglishClauses(sentence: SentenceSlice): SentenceSlice[] {
  const clauses: SentenceSlice[] = [];
  const separators = /,|\s+(?:aur|and|lekin)\s+/gi;
  let clauseStart = 0;
  let match: RegExpExecArray | null;

  const addClause = (start: number, end: number) => {
    const raw = sentence.text.slice(start, end);
    const text = raw.trim();
    if (!text) return;
    const leadingSpaces = raw.length - raw.trimStart().length;
    const absoluteStart = sentence.start + start + leadingSpaces;
    clauses.push({
      start: absoluteStart,
      end: absoluteStart + text.length,
      text,
    });
  };

  while ((match = separators.exec(sentence.text)) !== null) {
    addClause(clauseStart, match.index);
    clauseStart = match.index + match[0].length;
  }
  addClause(clauseStart, sentence.text.length);

  return clauses;
}

function findOutOfScope(original: string): OutOfScopeItem[] {
  const found: OutOfScopeItem[] = [];
  for (const [patternIndex, entry] of OUT_OF_SCOPE_PATTERNS.entries()) {
    const regex = makeFreshRegex(entry.pattern);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(original)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (found.some((item) => item.quote.start < end && start < item.quote.end)) continue;
      found.push({
        id: `out-${patternIndex}-${start}`,
        text: match[0],
        quote: { start, end, text: original.slice(start, end) },
        category: /\b(?:pages?|screens?|home|about|pricing|FAQ)\b/i.test(match[0])
          ? 'pages'
          : entry.category,
      });
    }
  }
  for (const sentence of splitSentencesWithOffsets(original)) {
    for (const clause of splitHinglishClauses(sentence)) {
      if (!HINGLISH_NEGATION_PATTERN.test(clause.text)) continue;
      const quote: Span = {
        start: clause.start,
        end: clause.end,
        text: original.slice(clause.start, clause.end),
      };
      if (found.some((item) => spansOverlap(item.quote, quote))) continue;
      found.push({
        id: `out-hinglish-${clause.start}`,
        text: clause.text,
        quote,
        category: 'features',
      });
    }
  }
  return found.sort((a, b) => a.quote.start - b.quote.start);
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
      outOfScope: [],
      conflicts: [],
      completeness: 0,
      createdAt,
    };
  }

  splitSentencesWithOffsets(original);

  type CandidateConfirmed = {
    category: Category;
    text: string;
    deliverable?: string;
    quote: Span;
    priority: number;
  };

  const candidates: CandidateConfirmed[] = [];
  const outOfScope = findOutOfScope(original);
  const approximateBudgetSpans: Span[] = [];
  const approximateBudget = UNCLEAR_LEXICON.find((entry) => entry.key === 'approximate-budget');
  if (approximateBudget) {
    const regex = makeFreshRegex(approximateBudget.pattern);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(original)) !== null) {
      approximateBudgetSpans.push({
        start: match.index,
        end: match.index + match[0].length,
        text: match[0],
      });
    }
  }

  for (const rule of CONFIRMED_RULES as ConfirmedRule[]) {
    const regex = makeFreshRegex(rule.pattern);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(original)) !== null) {
      if (match[0].length === 0) {
        regex.lastIndex += 1;
        continue;
      }

      const start = match.index;
      let end = start + match[0].length;
      if (rule.category === 'budget') {
        while (end > start && /[.,;:!?)]/.test(original[end - 1])) end -= 1;
      }
      const exactText = original.slice(start, end);

      if (!exactText) continue;
      const candidateSpan = { start, end, text: exactText };
      if (outOfScope.some((item) => spansOverlap(item.quote, candidateSpan))) continue;
      if (
        rule.category === 'budget' &&
        approximateBudgetSpans.some((span) => spansOverlap(span, candidateSpan))
      ) {
        continue;
      }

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

  const projectTypeDuplicates = new Set(
    candidates
      .filter((candidate) => candidate.text.startsWith('Include '))
      .map((candidate) => candidate.text.slice('Include '.length).trim().toLowerCase())
  );
  const uniqueCandidates = candidates.filter(
    (candidate) =>
      candidate.category !== 'project_type' ||
      !candidate.text.startsWith('Project type: ') ||
      !projectTypeDuplicates.has(
        candidate.text.slice('Project type: '.length).trim().toLowerCase()
      )
  );

  uniqueCandidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = b.quote.text.length - a.quote.text.length;
    if (lenDiff !== 0) return lenDiff;
    return a.quote.start - b.quote.start;
  });

  const acceptedCandidates: CandidateConfirmed[] = [];
  const seenConfirmedNormalized = new Set<string>();

  for (const candidate of uniqueCandidates) {
    const overlapsExisting = acceptedCandidates.some(
      (existing) =>
        existing.category === candidate.category &&
        spansOverlap(existing.quote, candidate.quote)
    );
    if (overlapsExisting) continue;

    const normKey = `${candidate.category}::${candidate.text.toLowerCase()}`;
    if (seenConfirmedNormalized.has(normKey)) continue;
    seenConfirmedNormalized.add(normKey);

    acceptedCandidates.push(candidate);
  }

  acceptedCandidates.sort((a, b) => a.quote.start - b.quote.start);

  const confirmed: Item[] = acceptedCandidates.map((candidate, index) => ({
    id: `conf-${index + 1}-${candidate.category}`,
    text: candidate.text,
    quote: candidate.quote,
    category: candidate.category,
  }));

  const confirmedCategories = new Set<Category>(confirmed.map((c) => c.category));

  const hasExplicitDevices =
    confirmedCategories.has('devices') ||
    makeFreshRegex(EXPLICIT_DEVICE_PATTERN).test(original);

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
        language: entry.language,
        quote,
        _spanLen: exactText.length,
      });
    }
  }

  unclearMatches.sort((a, b) => {
    if (b._spanLen !== a._spanLen) return b._spanLen - a._spanLen;
    return (a.quote?.start ?? 0) - (b.quote?.start ?? 0);
  });

  const unclear: UnclearItem[] = [];
  for (const candidate of unclearMatches) {
    if (!candidate.quote) continue;
    const overlaps = unclear.some(
      (existing) => existing.quote && spansOverlap(existing.quote, candidate.quote!)
    );
    if (overlaps) continue;
    const { _spanLen: _, ...cleanItem } = candidate;
    unclear.push(cleanItem);
  }

  unclear.sort((a, b) => (a.quote?.start ?? 0) - (b.quote?.start ?? 0));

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

  const deliverables: DeliverableItem[] = [];
  const seenDeliverables = new Set<string>();

  for (const candidate of acceptedCandidates) {
    if (!candidate.deliverable) continue;
    const key = candidate.deliverable.toLowerCase();
    if (seenDeliverables.has(key)) continue;
    seenDeliverables.add(key);
    deliverables.push({
      id: `deliv-conf-${deliverables.length + 1}`,
      text: candidate.deliverable,
      done: false,
      source: 'confirmed',
      category: candidate.category,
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

  const questions = buildQuestions(unclear, missing);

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
    outOfScope,
    conflicts: [],
    completeness,
    createdAt,
  };
}
