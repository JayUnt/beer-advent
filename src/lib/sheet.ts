import { EVENT, PREP, type EventConfig, type PrepConfig } from '../config';
import { PARTICIPANTS, type Participant } from '../data/participants';
import { parseLocalDate } from './dates';

/** One person's rating of one beer. `rating` is 0.25 to 5 in quarter steps. */
export interface Rating {
  day: number;
  name: string;
  rating: number;
  comment: string;
}

/** Everything the site needs from the sheet, in the shape the components use. */
export interface SheetData {
  event: EventConfig;
  participants: Participant[];
  prep: PrepConfig;
  ratings: Rating[];
}

/** How often the open site re-reads the sheet. */
export const REFRESH_MS = 2 * 60_000;

const CACHE_KEY = 'beer-advent:sheet';
const DAY_MS = 86_400_000;

/** The data bundled in the code. Used if the sheet can't be read and nothing is cached. */
export const BUNDLED: SheetData = {
  event: EVENT,
  participants: PARTICIPANTS,
  prep: PREP,
  ratings: [],
};

function isoDate(value: unknown): string | undefined {
  return typeof value === 'string' && parseLocalDate(value) ? value : undefined;
}

/**
 * Validates the JSON returned by the Apps Script endpoint (see apps-script/Code.gs).
 * Returns null if the payload isn't usable, so the caller can keep its current data.
 */
export function parseSheetPayload(raw: unknown): SheetData | null {
  if (!raw || typeof raw !== 'object') return null;
  const body = raw as { participants?: unknown; dates?: unknown; ratings?: unknown };
  if (!Array.isArray(body.participants)) return null;

  const participants: Participant[] = [];
  for (const item of body.participants) {
    if (!item || typeof item !== 'object') return null;
    const p = item as Record<string, unknown>;
    if (typeof p.number !== 'number' || !Number.isInteger(p.number) || p.number < 1) return null;
    if (typeof p.name !== 'string' || !p.name.trim()) return null;
    const optStr = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
    participants.push({
      number: p.number,
      name: p.name.trim(),
      droppedOff: p.droppedOff === true,
      pickedUp: p.pickedUp === true,
      beer: optStr(p.beer),
      brewery: optStr(p.brewery),
      beerName: optStr(p.beerName),
      photoUrl: optStr(p.photoUrl),
    });
  }
  if (participants.length === 0) return null;

  const dates = (body.dates && typeof body.dates === 'object' ? body.dates : {}) as Record<
    string,
    unknown
  >;

  // Day 1 is "First Beer" and the event runs through "Last Beer" (inclusive).
  // If either is missing, fall back to the bundled config.
  const first = parseLocalDate(isoDate(dates.firstBeer) ?? '');
  const last = parseLocalDate(isoDate(dates.lastBeer) ?? '');
  let event: EventConfig = EVENT;
  if (first) {
    const span = last ? Math.round((last.getTime() - first.getTime()) / DAY_MS) + 1 : 0;
    event = {
      ...EVENT,
      year: first.getFullYear(),
      startMonth: first.getMonth() + 1,
      startDay: first.getDate(),
      totalDays: span >= 1 ? span : EVENT.totalDays,
    };
  }

  const prep: PrepConfig = {
    dropoffDeadline: isoDate(dates.dropoffDeadline),
    pickupDate: isoDate(dates.pickupDate),
  };

  return { event, participants, prep, ratings: parseRatings(body.ratings) };
}

/** Keeps only well-formed ratings. A bad row is skipped rather than failing the whole read. */
function parseRatings(value: unknown): Rating[] {
  if (!Array.isArray(value)) return [];
  const out: Rating[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const ok =
      typeof r.day === 'number' &&
      Number.isInteger(r.day) &&
      typeof r.name === 'string' &&
      r.name.trim() !== '' &&
      isQuarterRating(r.rating);
    if (!ok) continue;
    out.push({
      day: r.day as number,
      name: (r.name as string).trim(),
      rating: r.rating as number,
      comment: typeof r.comment === 'string' ? r.comment.trim() : '',
    });
  }
  return out;
}

function isQuarterRating(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    value >= 0.25 &&
    value <= 5 &&
    Math.round(value * 4) === value * 4
  );
}

/** The last payload that was read successfully, if any. */
export function cachedSheetData(): SheetData | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? parseSheetPayload(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function saveCache(raw: unknown): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(raw));
  } catch {
    // Storage may be unavailable (private mode). The site still works without it.
  }
}

/** Reads the sheet endpoint. Throws if the request or the payload is bad. */
export async function fetchSheetData(url: string): Promise<SheetData> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Sheet request failed: ${res.status}`);
  const raw: unknown = await res.json();
  const parsed = parseSheetPayload(raw);
  if (!parsed) throw new Error('Sheet response was not in the expected format');
  saveCache(raw);
  return parsed;
}
