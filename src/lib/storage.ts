type ValidatedStorageRead<T> = {
  value: T;
  recovered: boolean;
};

export function readValidatedStorage<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T
): ValidatedStorageRead<T> {
  let storage: Storage;
  let raw: string | null;
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { value: fallback, recovered: false };
    }
    storage = window.localStorage;
    raw = storage.getItem(key);
  } catch {
    return { value: fallback, recovered: false };
  }

  if (raw === null) return { value: fallback, recovered: false };

  try {
    const value: unknown = JSON.parse(raw);
    if (isValid(value)) return { value, recovered: false };
  } catch {}

  try {
    storage.removeItem(key);
  } catch {}
  return { value: fallback, recovered: true };
}

export function writeStorage<T>(key: string, value: T): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
