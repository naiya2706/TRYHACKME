import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  hasCompletedTutorial,
  LANDING_SESSION_KEY,
  markLandingSeen,
  markTutorialComplete,
  shouldShowLanding,
  TUTORIAL_DONE_KEY,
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

  it('marks a skipped tutorial done in local storage', () => {
    const values = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });

    expect(hasCompletedTutorial()).toBe(false);
    markTutorialComplete();
    expect(values.get(TUTORIAL_DONE_KEY)).toBe('true');
    expect(hasCompletedTutorial()).toBe(true);
  });

  it('falls back safely when browser storage is blocked', () => {
    vi.stubGlobal('window', {
      get sessionStorage() {
        throw new Error('Storage blocked');
      },
      get localStorage() {
        throw new Error('Storage blocked');
      },
    });

    expect(shouldShowLanding()).toBe(true);
    expect(hasCompletedTutorial()).toBe(false);
    expect(() => markLandingSeen()).not.toThrow();
    expect(() => markTutorialComplete()).not.toThrow();
  });
});
