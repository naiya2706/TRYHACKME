import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LANDING_SESSION_KEY,
  markLandingSeen,
  shouldShowLanding,
} from './onboarding';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('onboarding preferences', () => {
  it('shows landing until skipped and remembers the skip for this session', () => {
    const values = new Map<string, string>();
    vi.stubGlobal('window', {
      sessionStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });

    expect(shouldShowLanding()).toBe(true);
    markLandingSeen();
    expect(values.get(LANDING_SESSION_KEY)).toBe('true');
    expect(shouldShowLanding()).toBe(false);
  });

  it('falls back safely when browser storage is blocked', () => {
    vi.stubGlobal('window', {
      get sessionStorage() {
        throw new Error('Storage blocked');
      },
    });

    expect(shouldShowLanding()).toBe(true);
    expect(() => markLandingSeen()).not.toThrow();
  });
});
