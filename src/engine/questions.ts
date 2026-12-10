import type { MissingItem, QuestionItem, UnclearItem } from './types';

const PRIORITY_RANK: Record<QuestionItem['priority'], number> = {
  critical: 0,
  important: 1,
  clarify: 2,
  nice: 3,
};

function normalizeQuestion(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function buildQuestions(
  unclear: UnclearItem[],
  missing: MissingItem[]
): QuestionItem[] {
  const seen = new Set<string>();
  const collected: QuestionItem[] = [];

  // Map missing categories to their priority so clarifying questions inherit critical priority when tied to a critical category
  const missingPriorityByCategory = new Map(
    missing.map((m) => [m.category, m.priority])
  );

  for (const item of missing) {
    const key = normalizeQuestion(item.question);
    if (!seen.has(key)) {
      seen.add(key);
      collected.push({
        id: `q-missing-${item.category}`,
        text: item.question,
        category: item.category,
        priority: item.priority,
      });
    }
  }

  for (const item of unclear) {
    const key = normalizeQuestion(item.question);
    if (!seen.has(key)) {
      seen.add(key);
      const inferredPriority = missingPriorityByCategory.get(item.category) ?? 'clarify';
      collected.push({
        id: `q-unclear-${item.id}`,
        text: item.question,
        category: item.category,
        priority: inferredPriority === 'nice' ? 'clarify' : inferredPriority,
      });
    }
  }

  collected.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

  return collected;
}
