/**
 * Safe localStorage helpers
 * Centralizes JSON parsing to avoid duplicate try/catch blocks.
 */

export function getParsedLocalStorageItem<T>(key: string): T | null {
  const rawValue = localStorage.getItem(key);
  if (!rawValue) {
    return null;
  }

  try {
    return JSON.parse(rawValue) as T;
  } catch {
    return null;
  }
}
