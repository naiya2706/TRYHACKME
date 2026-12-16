import { useCallback, useState } from 'react';

export type ValidatedStorageRead<T> = {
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

export function readStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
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

export function readRawStorage(key: string, fallback: string): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : raw;
  } catch {
    return fallback;
  }
}

export function writeRawStorage(key: string, value: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => readStorage(key, initialValue));

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      setStoredValue((prev) => {
        const next = value instanceof Function ? value(prev) : value;
        writeStorage(key, next);
        return next;
      });
    },
    [key]
  );

  return [storedValue, setValue] as const;
}
