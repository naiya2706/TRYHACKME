import {
  BRIEF_SAATHI_KNOWLEDGE,
  BRIEF_SAATHI_REFUSAL,
  type KnowledgeEntry,
} from './knowledge';

function normalize(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

const FILLER_WORDS = new Set([
  'a', 'about', 'an', 'and', 'are', 'can', 'do', 'does', 'for', 'how', 'i',
  'in', 'is', 'it', 'me', 'my', 'of', 'the', 'to', 'what', 'with',
]);

function matchTokens(text: string): string[] {
  return normalize(text)
    .split(' ')
    .filter((word) => word && !FILLER_WORDS.has(word))
    .map((word) => {
      if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
      if (word.length > 4 && word.endsWith('s') && !word.endsWith('ss')) {
        return word.slice(0, -1);
      }
      return word;
    });
}

function scoreEntry(query: string, entry: KnowledgeEntry): number {
  let score = 0;
  const normalizedQuery = normalize(query);
  const queryTokens = matchTokens(query);
  for (const rawKeyword of [...entry.keywords, entry.question]) {
    const normalizedKeyword = normalize(rawKeyword);
    const keywordTokens = matchTokens(rawKeyword);
    if (!keywordTokens.length) continue;

    const isExactPhrase =
      normalizedQuery === normalizedKeyword ||
      normalizedQuery.startsWith(`${normalizedKeyword} `) ||
      normalizedQuery.endsWith(` ${normalizedKeyword}`) ||
      normalizedQuery.includes(` ${normalizedKeyword} `);
    if (
      isExactPhrase &&
      (keywordTokens.length > 1 ||
        normalizedQuery === normalizedKeyword ||
        (keywordTokens[0].length >= 7 && keywordTokens[0] !== 'briefready'))
    ) {
      score += keywordTokens.length > 1 || keywordTokens[0].length >= 7 ? 2 : 1;
      continue;
    }

    if (keywordTokens.length < 2 || keywordTokens.length > queryTokens.length) continue;
    const phraseMatches = queryTokens.some((_, index) =>
      keywordTokens.every((word, offset) => queryTokens[index + offset] === word)
    );
    if (phraseMatches) {
      score += 2;
    }
  }
  return score;
}

export function matchBriefSaathiQuestion(message: string): string {
  const query = normalize(message);
  if (!query) return BRIEF_SAATHI_REFUSAL;

  let bestEntry: KnowledgeEntry | null = null;
  let bestScore = 0;
  for (const entry of BRIEF_SAATHI_KNOWLEDGE) {
    const score = scoreEntry(query, entry);
    if (score > bestScore) {
      bestEntry = entry;
      bestScore = score;
    }
  }

  return bestEntry && bestScore >= 2 ? bestEntry.answer : BRIEF_SAATHI_REFUSAL;
}
