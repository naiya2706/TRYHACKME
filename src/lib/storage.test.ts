import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  readValidatedStorage,
  writeStorage,
} from './storage';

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

    expect(
      readValidatedStorage('brief', { fallback: true }, (value): value is { fallback: boolean } =>
        typeof value === 'object' && value !== null && 'fallback' in value
      )
    ).toEqual({ value: { fallback: true }, recovered: false });
    expect(writeStorage('brief', {})).toBe(false);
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

    expect(readValidatedStorage('brief', [], Array.isArray)).toEqual({
      value: [],
      recovered: false,
    });
    expect(writeStorage('brief', ['saved'])).toBe(false);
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
