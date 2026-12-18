import {
  INTERNAL_COPY_TYPE,
  rememberProgrammaticCopy,
} from './clipboard';
import type {
  Brief,
  ChangeLogEntry,
  DeliverableItem,
  Item,
  MissingItem,
  QuestionItem,
  Span,
  UnclearItem,
} from '../engine/types';

export type ExportableBrief = Brief & {
  title?: string;
  notes?: string;
  replySpans?: Span[];
  changeLog?: ChangeLogEntry[];
};

function statusLabel(score: number): string {
  if (score >= 75) return 'Ready';
  if (score >= 45) return 'Almost ready';
  return 'Needs clarification';
}

export function toMarkdown(brief: ExportableBrief): string {
  const title = brief.title?.trim() || 'Project Brief Draft';
  const lines: string[] = [];

  lines.push(`# ${title}`);
  lines.push('');
  lines.push(
    `**Completeness:** ${brief.completeness}% (${statusLabel(brief.completeness)}) · **Generated:** ${new Date(
      brief.createdAt
    ).toLocaleDateString()}`
  );
  lines.push('');

  lines.push('## Original Request');
  lines.push('');
  for (const line of brief.original.split(/\r?\n/)) {
    lines.push(`> ${line}`);
  }
  lines.push('');

  lines.push(`## Confirmed Requirements (${brief.confirmed.length})`);
  lines.push('');
  if (brief.confirmed.length === 0) {
    lines.push('- _None explicitly confirmed in the request._');
  } else {
    for (const item of brief.confirmed) {
      const quote = item.quote ? ` — _"${item.quote.text}"_` : '';
      const edited = item.edited ? ' *(edited)*' : '';
      const source = item.fromClientReply ? ' *(From client reply)*' : '';
      lines.push(`- ${item.text}${quote}${edited}${source}`);
    }
  }
  lines.push('');

  lines.push(`## Unclear Wording (${brief.unclear.length})`);
  lines.push('');
  if (brief.unclear.length === 0) {
    lines.push('- _No vague or subjective terms detected._');
  } else {
    for (const item of brief.unclear) {
      lines.push(`- **${item.term}**: ${item.why}`);
      lines.push(`  - _Question:_ ${item.question}`);
    }
  }
  lines.push('');

  lines.push(`## Out of Scope (Client Said No) (${brief.outOfScope.length})`);
  lines.push('');
  if (brief.outOfScope.length === 0) {
    lines.push('- _No exclusions explicitly stated._');
  } else {
    for (const item of brief.outOfScope) {
      lines.push(`- ${item.text} — _"${item.quote.text}"_`);
    }
  }
  lines.push('');

  lines.push(`## Missing Decisions (${brief.missing.length})`);
  lines.push('');
  if (brief.missing.length === 0) {
    lines.push('- _All core decision areas are covered._');
  } else {
    for (const item of brief.missing) {
      lines.push(`- **[${item.priority.toUpperCase()}]** ${item.text}`);
      lines.push(`  - _Question:_ ${item.question}`);
    }
  }
  lines.push('');

  lines.push(`## Deliverables Checklist (${brief.deliverables.length})`);
  lines.push('');
  if (brief.deliverables.length === 0) {
    lines.push('- _No deliverables listed yet._');
  } else {
    for (const deliverable of brief.deliverables) {
      const mark = deliverable.done ? 'x' : ' ';
      const needsConfirmation = deliverable.source === 'pending' &&
        !deliverable.text.includes('To be confirmed');
      const badge = needsConfirmation ? ' *(To be confirmed)*' : '';
      lines.push(`- [${mark}] ${deliverable.text}${badge}`);
    }
  }
  lines.push('');

  lines.push(`## Questions for the Client (${brief.questions.length})`);
  lines.push('');
  lines.push(
    `**Answered:** ${brief.questions.filter((question) => question.status === 'answered').length} · **Open:** ${brief.questions.filter((question) => question.status === 'open').length} · **Conflicting:** ${brief.questions.filter((question) => question.status === 'conflicting').length}`
  );
  lines.push('');
  if (brief.questions.length === 0) {
    lines.push('1. _No open questions._');
  } else {
    brief.questions.forEach((question, questionIndex) => {
      const answer = question.answerQuote ? ` — Answer: "${question.answerQuote.text}"` : '';
      lines.push(`${questionIndex + 1}. [${question.status}] ${question.text}${answer}`);
    });
  }

  lines.push('');
  lines.push('## Conflicts');
  lines.push('');
  const conflicts = brief.conflicts ?? [];
  if (conflicts.length === 0) {
    lines.push('- No conflicting values detected.');
  } else {
    for (const conflict of conflicts) {
      lines.push(
        `- **${conflict.category}** (${conflict.status}): previously "${conflict.oldQuote.text}"; reply "${conflict.newQuote.text}".`
      );
    }
  }

  if (brief.notes?.trim()) {
    lines.push('');
    lines.push('## Notes');
    lines.push('');
    lines.push(brief.notes.trim());
  }

  lines.push('');
  lines.push('## Change log');
  lines.push('');
  if (!brief.changeLog?.length) {
    lines.push('- No changes recorded.');
  } else {
    for (const entry of brief.changeLog) {
      const score =
        entry.beforeScore !== undefined && entry.afterScore !== undefined
          ? ` (${entry.beforeScore}% → ${entry.afterScore}%)`
          : '';
      lines.push(`- ${new Date(entry.time).toLocaleString()} — ${entry.action}${score}: ${entry.detail}`);
    }
  }

  lines.push('');
  lines.push(
    '---'
  );
  lines.push(
    '_Drafted from the provided request text only. Unconfirmed details must be verified with the client._'
  );

  return lines.join('\n');
}

export function toPlainText(brief: ExportableBrief): string {
  const title = brief.title?.trim() || 'Project Brief Draft';
  const lines: string[] = [];

  lines.push(title.toUpperCase());
  lines.push(`Completeness: ${brief.completeness}% (${statusLabel(brief.completeness)})`);
  lines.push('');
  lines.push('ORIGINAL REQUEST');
  lines.push(brief.original);
  lines.push('');

  lines.push(`CONFIRMED REQUIREMENTS (${brief.confirmed.length})`);
  if (brief.confirmed.length === 0) {
    lines.push('- None explicitly stated');
  } else {
    brief.confirmed.forEach((item: Item) => {
      const quote = item.quote ? ` ("${item.quote.text}")` : '';
      lines.push(`- ${item.text}${quote}`);
    });
  }
  lines.push('');

  lines.push(`UNCLEAR WORDING (${brief.unclear.length})`);
  if (brief.unclear.length === 0) {
    lines.push('- None');
  } else {
    brief.unclear.forEach((item: UnclearItem) => {
      lines.push(`- "${item.term}": ${item.why} -> ${item.question}`);
    });
  }
  lines.push('');

  lines.push(`MISSING DECISIONS (${brief.missing.length})`);
  if (brief.missing.length === 0) {
    lines.push('- None');
  } else {
    brief.missing.forEach((item: MissingItem) => {
      lines.push(`- [${item.priority.toUpperCase()}] ${item.text}`);
    });
  }
  lines.push('');

  lines.push(`OUT OF SCOPE (${brief.outOfScope.length})`);
  if (brief.outOfScope.length === 0) {
    lines.push('- None explicitly stated');
  } else {
    brief.outOfScope.forEach((item) => lines.push(`- ${item.text} ("${item.quote.text}")`));
  }
  lines.push('');

  lines.push(`DELIVERABLES CHECKLIST (${brief.deliverables.length})`);
  brief.deliverables.forEach((deliverable: DeliverableItem) => {
    const check = deliverable.done ? '[x]' : '[ ]';
    const needsConfirmation = deliverable.source === 'pending' &&
      !deliverable.text.includes('To be confirmed');
    const tag = needsConfirmation ? ' (To be confirmed)' : '';
    lines.push(`${check} ${deliverable.text}${tag}`);
  });
  lines.push('');

  lines.push(`QUESTIONS FOR THE CLIENT (${brief.questions.length})`);
  brief.questions.forEach((question: QuestionItem, questionIndex: number) => {
    lines.push(`${questionIndex + 1}. [${question.status}] ${question.text}`);
  });
  lines.push('');
  lines.push('CONFLICTS');
  if (!brief.conflicts?.length) {
    lines.push('- None');
  } else {
    brief.conflicts.forEach((conflict) =>
      lines.push(
        `- ${conflict.category} (${conflict.status}): "${conflict.oldQuote.text}" / "${conflict.newQuote.text}"`
      )
    );
  }

  if (brief.notes?.trim()) {
    lines.push('');
    lines.push('NOTES');
    lines.push(brief.notes.trim());
  }

  return lines.join('\n');
}

export function toQuestionsOnly(brief: ExportableBrief): string {
  const questions = brief.questions.filter((question) => question.status !== 'answered');
  const conflicts = (brief.conflicts ?? []).filter(
    (conflict) => conflict.status === 'conflicting' || conflict.status === 'to-be-confirmed'
  );
  if (questions.length === 0 && conflicts.length === 0) {
    return 'No open questions for the client.';
  }
  const lines = questions
    .map((question, questionIndex) => `${questionIndex + 1}. ${question.text}`);
  if (conflicts.length) {
    lines.push(
      '',
      'Values to confirm:',
      ...conflicts.map(
        (conflict) =>
          `- ${conflict.category}: previously "${conflict.oldQuote.text}" / reply "${conflict.newQuote.text}"`
      )
    );
  }
  return lines.join('\n');
}

export function toClientEmail(brief: ExportableBrief): string {
  const title = brief.title?.trim() || 'your project';
  const questions = brief.questions.filter((question) => question.status !== 'answered');
  const lines: string[] = [];

  lines.push(`Subject: Quick clarifying questions for ${title}`);
  lines.push('');
  lines.push('Hi there,');
  lines.push('');
  lines.push(
    'Thanks for sending over the details! Before I put together an accurate scope, timeline, and quote, could you confirm a few quick questions?'
  );
  lines.push('');

  if (questions.length === 0) {
    lines.push('Everything looks very clear on our end—let me know if there is anything else to add before we kick off.');
  } else {
    questions.forEach((question, questionIndex) => {
      lines.push(`${questionIndex + 1}. ${question.text}`);
    });
  }

  const conflicts = (brief.conflicts ?? []).filter(
    (conflict) => conflict.status === 'conflicting' || conflict.status === 'to-be-confirmed'
  );
  if (conflicts.length) {
    lines.push('');
    lines.push('A few values need confirmation because the messages differ:');
    conflicts.forEach((conflict) => {
      lines.push(
        `- ${conflict.category}: earlier “${conflict.oldQuote.text}”; latest “${conflict.newQuote.text}”`
      );
    });
  }

  lines.push('');
  lines.push('Once you reply with these details, I can lock in the deliverables and next steps right away.');
  lines.push('');
  lines.push('Best regards,');

  return lines.join('\n');
}

export function toJson(brief: ExportableBrief): string {
  return JSON.stringify(
    {
      schemaVersion: 1,
      ...brief,
      replySpans: brief.replySpans ?? [],
      changeLog: brief.changeLog ?? [],
    },
    null,
    2
  );
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard?.write &&
      typeof ClipboardItem !== 'undefined'
    ) {
      const clipboardItem = new ClipboardItem({
        'text/plain': new Blob([text], { type: 'text/plain' }),
        [INTERNAL_COPY_TYPE]: new Blob(['briefready'], {
          type: INTERNAL_COPY_TYPE,
        }),
      });
      await navigator.clipboard.write([clipboardItem]);
      return true;
    }
  } catch {
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      rememberProgrammaticCopy(text);
      return true;
    }
  } catch {}

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (ok) rememberProgrammaticCopy(text);
    return ok;
  } catch {
    return false;
  }
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
