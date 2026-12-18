export type ParsedReplyAnswer = {
  stableId?: string;
  number: number;
  answer: string;
};

export type ClientConfirmationResponse = {
  id: string;
  decision: 'agree' | 'disagree';
  note: string;
};

const CLIENT_CONFIRMATION_HEADER = '[BRIEFREADY-CONFIRM v1]';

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

export function isClientConfirmationReply(text: string): boolean {
  return text.trimStart().startsWith(CLIENT_CONFIRMATION_HEADER);
}

export function formatClientConfirmation(
  responses: ClientConfirmationResponse[]
): string {
  if (
    responses.length === 0 ||
    responses.length > 200 ||
    responses.some(
      (response) =>
        !response.id ||
        response.id.length > 200 ||
        !['agree', 'disagree'].includes(response.decision) ||
        response.note.length > 2_000
    ) ||
    new Set(responses.map((response) => response.id)).size !== responses.length
  ) {
    throw new Error('This client confirmation is invalid.');
  }
  return `${CLIENT_CONFIRMATION_HEADER}\n${JSON.stringify({
    v: 1,
    items: responses,
  })}`;
}

export function parseClientConfirmation(
  text: string
): ClientConfirmationResponse[] | null {
  if (!isClientConfirmationReply(text)) return null;
  if (text.length > 100_000) throw new Error('This client confirmation is too long.');

  const [header, json, ...extra] = text.trim().split(/\r?\n/);
  if (header !== CLIENT_CONFIRMATION_HEADER || !json || extra.length > 0) {
    throw new Error('This client confirmation is malformed.');
  }

  let payload: unknown;
  try {
    payload = JSON.parse(json) as unknown;
  } catch {
    throw new Error('This client confirmation is malformed.');
  }
  if (
    payload === null ||
    typeof payload !== 'object' ||
    (payload as { v?: unknown }).v !== 1 ||
    !Array.isArray((payload as { items?: unknown }).items)
  ) {
    throw new Error('This client confirmation is malformed.');
  }

  const responses = (payload as { items: unknown[] }).items;
  if (
    responses.length === 0 ||
    responses.length > 200 ||
    responses.some(
      (response) =>
        response === null ||
        typeof response !== 'object' ||
        typeof (response as ClientConfirmationResponse).id !== 'string' ||
        !(response as ClientConfirmationResponse).id ||
        (response as ClientConfirmationResponse).id.length > 200 ||
        !['agree', 'disagree'].includes(
          String((response as ClientConfirmationResponse).decision)
        ) ||
        typeof (response as ClientConfirmationResponse).note !== 'string' ||
        (response as ClientConfirmationResponse).note.length > 2_000
    ) ||
    new Set(
      responses.map((response) => (response as ClientConfirmationResponse).id)
    ).size !== responses.length
  ) {
    throw new Error('This client confirmation is malformed.');
  }
  return responses as ClientConfirmationResponse[];
}
