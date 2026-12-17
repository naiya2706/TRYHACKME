import { describe, expect, it } from 'vitest';
import {
  INTERNAL_COPY_TYPE,
  isInternalClipboardPaste,
  markInternalCopy,
} from './clipboard';

function createClipboardData(): Pick<DataTransfer, 'types' | 'getData' | 'setData'> {
  const entries = new Map<string, string>();
  return {
    get types() {
      return Array.from(entries.keys());
    },
    getData: (type: string) => entries.get(type) ?? '',
    setData: (type: string, value: string) => {
      entries.set(type, value);
    },
  };
}

describe('clipboard source guard', () => {
  it('blocks copied app text and allows unmarked external text', () => {
    const appClipboard = createClipboardData();
    markInternalCopy(appClipboard, 'Project type: website');
    appClipboard.setData('text/plain', 'Project type: website');

    expect(appClipboard.getData(INTERNAL_COPY_TYPE)).toBe('briefready');
    expect(isInternalClipboardPaste(appClipboard)).toBe(true);

    const externalClipboard = createClipboardData();
    externalClipboard.setData('text/plain', 'A client request from email');
    expect(isInternalClipboardPaste(externalClipboard)).toBe(false);
  });

  it('still blocks app text when the browser drops its clipboard marker', () => {
    const appClipboard = createClipboardData();
    markInternalCopy(appClipboard, 'A copied project title');

    const strippedClipboard = createClipboardData();
    strippedClipboard.setData('text/plain', 'A copied project title');

    expect(isInternalClipboardPaste(strippedClipboard)).toBe(true);
  });
});
