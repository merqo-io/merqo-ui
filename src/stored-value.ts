/** Reads a JSON value; null on a missing key, bad JSON, rejected parse or blocked storage. */
export function readStored<T = unknown>(
  key: string,
  parse?: (raw: unknown) => T | null,
  storage?: Storage,
): T | null {
  try {
    const raw = (storage ?? localStorage).getItem(key);
    if (raw === null) return null;
    const value: unknown = JSON.parse(raw);
    return parse ? parse(value) : (value as T);
  } catch {
    return null;
  }
}

export function writeStored(
  key: string,
  value: unknown,
  storage?: Storage,
): boolean {
  try {
    (storage ?? localStorage).setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStored(key: string, storage?: Storage): void {
  try {
    (storage ?? localStorage).removeItem(key);
  } catch {
    // Blocked storage (private mode) is treated as already empty.
  }
}
