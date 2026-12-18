export const LANDING_SESSION_KEY = 'briefready:landing-seen';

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
