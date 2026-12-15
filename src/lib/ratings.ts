import type { Rating } from './sheet';

/** Ratings run from 0.25 to 5 stars, in quarter steps. */
export const MIN_RATING = 0.25;
export const MAX_RATING = 5;
export const MAX_NAME_LENGTH = 30;
export const MAX_COMMENT_LENGTH = 500;

/** Rounds to the nearest quarter star. */
export function roundToQuarter(value: number): number {
  return Math.round(value * 4) / 4;
}

export function isQuarterRating(value: number): boolean {
  return value >= MIN_RATING && value <= MAX_RATING && roundToQuarter(value) === value;
}

/** Returns a message for the first problem with the form, or null if it's fine. */
export function validateRatingForm(input: {
  rating: number;
  name: string;
  comment: string;
}): string | null {
  if (!isQuarterRating(input.rating)) return 'Pick a rating from ¼ to 5 stars.';
  const name = input.name.trim();
  if (!name) return 'Enter your name.';
  if (name.length > MAX_NAME_LENGTH) return `Keep your name to ${MAX_NAME_LENGTH} characters.`;
  if (input.comment.trim().length > MAX_COMMENT_LENGTH) {
    return `Keep your comment to ${MAX_COMMENT_LENGTH} characters.`;
  }
  return null;
}

/** Average of the ratings, or undefined when there are none. */
export function averageRating(list: Rating[]): number | undefined {
  if (list.length === 0) return undefined;
  return list.reduce((sum, r) => sum + r.rating, 0) / list.length;
}

/** Ratings for one day's beer. */
export function ratingsForDay(all: Rating[], day: number): Rating[] {
  return all.filter((r) => r.day === day);
}

/** Finds a person's rating for a day. Names match regardless of case. */
export function ratingBy(all: Rating[], day: number, name: string): Rating | undefined {
  const key = name.trim().toLowerCase();
  if (!key) return undefined;
  return all.find((r) => r.day === day && r.name.trim().toLowerCase() === key);
}

/** Up to two decimals, without trailing zeros: 4 -> "4", 4.5 -> "4.5", 4.1667 -> "4.17". */
export function formatRating(value: number): string {
  return String(Number(value.toFixed(2)));
}

export interface RatingSubmission {
  day: number;
  name: string;
  rating: number;
  comment: string;
}

/**
 * Sends a rating to the Apps Script endpoint (see apps-script/Code.gs). Uses a
 * text/plain body so the browser doesn't need a CORS preflight, which Apps Script
 * doesn't answer. Throws with a readable message if the save fails.
 */
export async function submitRating(url: string, input: RatingSubmission): Promise<void> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        day: input.day,
        name: input.name.trim(),
        rating: input.rating,
        comment: input.comment.trim(),
      }),
    });
  } catch {
    throw new Error("Couldn't reach the sheet. Check your connection and try again.");
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // Fall through: a non-JSON reply means the endpoint isn't set up for ratings yet.
  }
  if (!res.ok || !body || typeof body !== 'object') {
    throw new Error("Couldn't save your rating. Try again in a moment.");
  }
  const error = (body as { error?: unknown }).error;
  if (typeof error === 'string') throw new Error(error);
}
