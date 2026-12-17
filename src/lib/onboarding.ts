export const LANDING_SESSION_KEY = 'briefready:landing-seen';
export const TUTORIAL_DONE_KEY = 'briefready:tutorial-done';

export function shouldShowLanding(): boolean {
  try {
    return typeof window !== 'undefined' &&
      window.sessionStorage.getItem(LANDING_SESSION_KEY) !== 'true';
  } catch {
    return true;
  }
}

export function markLandingSeen(): void {
  try {
    window.sessionStorage.setItem(LANDING_SESSION_KEY, 'true');
  } catch {
    // The welcome screen can still be skipped for this page load.
  }
}

export function hasCompletedTutorial(): boolean {
  try {
    return typeof window !== 'undefined' &&
      window.localStorage.getItem(TUTORIAL_DONE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markTutorialComplete(): void {
  try {
    window.localStorage.setItem(TUTORIAL_DONE_KEY, 'true');
  } catch {
    // The current tutorial can still be dismissed for this page load.
  }
}
