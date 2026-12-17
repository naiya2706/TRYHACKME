import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  readValidatedStorage,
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

  it('clears malformed persisted data and reports recovery', () => {
    const values = new Map([['history', '{broken']]);
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        removeItem: (key: string) => values.delete(key),
      },
    });

    expect(readValidatedStorage('history', [], Array.isArray)).toEqual({
      value: [],
      recovered: true,
    });
    expect(values.has('history')).toBe(false);
  });

  it('clears valid JSON with an invalid schema and reports recovery', () => {
    const values = new Map([['live-mode', '"sometimes"']]);
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        removeItem: (key: string) => values.delete(key),
      },
    });

    expect(
      readValidatedStorage('live-mode', false, (value): value is boolean => typeof value === 'boolean')
    ).toEqual({ value: false, recovered: true });
    expect(values.has('live-mode')).toBe(false);
  });
});
