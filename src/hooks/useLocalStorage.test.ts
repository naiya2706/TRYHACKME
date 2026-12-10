import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  readRawStorage,
  readStorage,
  writeRawStorage,
  writeStorage,
} from './useLocalStorage';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('storage helpers', () => {
  it('falls back safely when localStorage is unavailable', () => {
    vi.stubGlobal('window', {
      get localStorage() {
        throw new Error('Storage access is blocked');
      },
    });

    expect(readStorage('brief', { fallback: true })).toEqual({ fallback: true });
    expect(readRawStorage('theme', 'light')).toBe('light');
    expect(writeStorage('brief', {})).toBe(false);
    expect(writeRawStorage('theme', 'dark')).toBe(false);
  });

  it('handles quota failures without interrupting state updates', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => null,
        setItem: () => {
          throw new Error('Quota exceeded');
        },
      },
    });

    expect(readStorage('brief', [])).toEqual([]);
    expect(writeStorage('brief', ['saved'])).toBe(false);
    expect(writeRawStorage('theme', 'dark')).toBe(false);
  });
});
