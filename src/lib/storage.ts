const BASE_KEY = 'beer-advent:revealed';

/** Preview mode (`?date=`) uses its own key so it never pollutes real progress. */
function keyFor(preview: boolean): string {
  return preview ? `${BASE_KEY}:preview` : BASE_KEY;
}

export function loadRevealed(preview: boolean): number[] {
  try {
    const raw = localStorage.getItem(keyFor(preview));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

export function saveRevealed(preview: boolean, days: number[]): void {
  try {
    localStorage.setItem(keyFor(preview), JSON.stringify(days));
  } catch {
    // Storage may be unavailable (private mode); reveal still works for the session.
  }
}

const RATER_KEY = 'beer-advent:rater';

/** The name this phone last used to rate, so it's filled in next time. */
export function loadRaterName(): string {
  try {
    return localStorage.getItem(RATER_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveRaterName(name: string): void {
  try {
    localStorage.setItem(RATER_KEY, name);
  } catch {
    // Storage may be unavailable; the name just won't be remembered.
  }
}
