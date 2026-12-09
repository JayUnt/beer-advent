import { EVENT, type EventConfig } from '../config';

export type Phase = 'before' | 'active' | 'after' | 'nudge';

export interface EventState {
  phase: Phase;
  /** Current day number (1..totalDays). 0 before the event starts. */
  day: number;
}

const MS_PER_DAY = 86_400_000;

/** Whole-day index of the local calendar date (DST-safe). */
function localDayIndex(d: Date): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / MS_PER_DAY);
}

/** Local midnight of Day 1. */
export function eventStart(cfg: EventConfig = EVENT): Date {
  return new Date(cfg.year, cfg.startMonth - 1, cfg.startDay);
}

/** Local midnight of the given day number (1-based). */
export function dateForDay(day: number, cfg: EventConfig = EVENT): Date {
  return new Date(cfg.year, cfg.startMonth - 1, cfg.startDay + day - 1);
}

/** Parse a `YYYY-MM-DD` string as local midnight. Returns null if invalid. */
export function parseLocalDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d] = m;
  const date = new Date(+y, +mo - 1, +d);
  const valid = date.getFullYear() === +y && date.getMonth() === +mo - 1 && date.getDate() === +d;
  return valid ? date : null;
}

export function getEventState(now: Date, cfg: EventConfig = EVENT): EventState {
  const today = localDayIndex(now);
  const diff = today - localDayIndex(eventStart(cfg));
  if (diff < 0) return { phase: 'before', day: 0 };
  const nextYearNudge = localDayIndex(new Date(cfg.year + 1, 10, 15));
  if (today >= nextYearNudge) return { phase: 'nudge', day: cfg.totalDays };
  if (diff >= cfg.totalDays) return { phase: 'after', day: cfg.totalDays };
  return { phase: 'active', day: diff + 1 };
}

/**
 * Parse a `?date=YYYY-MM-DD` (optionally `THH:mm`) preview override.
 * Returns null if absent or invalid. Without a time, noon is used.
 */
export function parseDateOverride(search: string): Date | null {
  const raw = new URLSearchParams(search).get('date');
  if (!raw) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/.exec(raw.trim());
  if (!m) return null;
  const [, y, mo, d, h = '12', mi = '00'] = m;
  const date = new Date(+y, +mo - 1, +d, +h, +mi);
  const valid =
    date.getFullYear() === +y &&
    date.getMonth() === +mo - 1 &&
    date.getDate() === +d &&
    +h < 24 &&
    +mi < 60;
  return valid ? date : null;
}

/** Breakdown of the time remaining until `target`. Clamped at zero. */
export function timeUntil(target: Date, now: Date) {
  const total = Math.max(0, target.getTime() - now.getTime());
  const secs = Math.floor(total / 1000);
  return {
    days: Math.floor(secs / 86_400),
    hours: Math.floor((secs % 86_400) / 3600),
    minutes: Math.floor((secs % 3600) / 60),
    seconds: secs % 60,
  };
}

/** The date override from the current URL, or null in normal use. */
export function currentOverride(): Date | null {
  return typeof window === 'undefined' ? null : parseDateOverride(window.location.search);
}

const loadedAt = Date.now();

/** "Now", honoring the `?date=` preview override (which keeps ticking). */
export function getNow(): Date {
  const override = currentOverride();
  if (!override) return new Date();
  return new Date(override.getTime() + (Date.now() - loadedAt));
}
