export const INTERNAL_COPY_TYPE = 'application/x-briefready-copy';

const recentAppCopies = new Set<string>();

function rememberCopy(text: string): void {
  if (!text) return;
  recentAppCopies.add(text);
  if (recentAppCopies.size > 20) {
    const oldestCopy = recentAppCopies.values().next().value;
    if (oldestCopy) recentAppCopies.delete(oldestCopy);
  }
}

export function markInternalCopy(
  clipboardData: Pick<DataTransfer, 'setData' | 'getData'>,
  text: string
): void {
  if (!text) return;

  try {
    clipboardData.setData(INTERNAL_COPY_TYPE, 'briefready');
    if (clipboardData.getData(INTERNAL_COPY_TYPE) === 'briefready') return;
  } catch {
    rememberCopy(text);
    return;
  }

  rememberCopy(text);
}

export function isInternalClipboardPaste(
  clipboardData: Pick<DataTransfer, 'types' | 'getData'>
): boolean {
  try {
    if (
      Array.from(clipboardData.types).includes(INTERNAL_COPY_TYPE) &&
      clipboardData.getData(INTERNAL_COPY_TYPE) === 'briefready'
    ) {
      return true;
    }
  } catch {
    return false;
  }

  const pastedText = clipboardData.getData('text/plain');
  if (!recentAppCopies.has(pastedText)) return false;
  recentAppCopies.delete(pastedText);
  return true;
}

export function rememberProgrammaticCopy(text: string): void {
  rememberCopy(text);
}
