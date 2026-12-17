export type ParsedReplyAnswer = {
  stableId?: string;
  number: number;
  answer: string;
};

export function formatReplyAnswers(
  questions: Array<{ id: string; text: string }>,
  answers: Record<string, string>
): string {
  const lines = ['[BRIEFREADY-REPLY v1]'];
  questions.forEach((question, index) => {
    const answer = answers[question.id]?.trim();
    if (answer) lines.push(`Q${index + 1}: ${answer}`);
  });
  lines.push('-- Stable question ids --');
  questions.forEach((question, index) => {
    const answer = answers[question.id]?.trim();
    if (answer) lines.push(`Q${index + 1}_ID: ${question.id}`);
  });
  return lines.join('\n');
}

export function parseReplyFormat(text: string): ParsedReplyAnswer[] {
  if (!text.includes('[BRIEFREADY-REPLY v1]')) return [];

  const ids = new Map<number, string>();
  for (const match of text.matchAll(/^Q(\d+)_ID:\s*(.+)$/gm)) {
    ids.set(Number(match[1]), match[2].trim());
  }

  const answers: ParsedReplyAnswer[] = [];
  for (const match of text.matchAll(/^Q(\d+)(?:\s*\[([^\]]+)\])?:\s*(.+)$/gm)) {
    const number = Number(match[1]);
    const stableId = match[2]?.trim() || ids.get(number);
    const answer = match[3].trim();
    if (answer) answers.push({ number, stableId, answer });
  }
  return answers;
}
