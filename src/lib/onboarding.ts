export const LANDING_SESSION_KEY = 'briefready:landing-seen';
export const TUTORIAL_SESSION_KEY = 'briefready:tutorial-started';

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

export function shouldStartTutorial(): boolean {
  try {
    return typeof window !== 'undefined' &&
      window.sessionStorage.getItem(TUTORIAL_SESSION_KEY) !== 'true';
  } catch {
    return true;
  }
}

export function markTutorialStarted(): void {
  try {
    window.sessionStorage.setItem(TUTORIAL_SESSION_KEY, 'true');
  } catch {
    // The tutorial can still be shown for this page load.
  }
}
