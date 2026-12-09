import { describe, expect, it } from 'vitest';
import type { EventConfig } from '../config';
import { dateForDay, getEventState, parseDateOverride, timeUntil } from './dates';

const cfg: EventConfig = { year: 2026, startMonth: 12, startDay: 13, totalDays: 12 };

describe('getEventState', () => {
  it('is "before" on Dec 12 even at 23:59', () => {
    expect(getEventState(new Date(2026, 11, 12, 23, 59), cfg)).toEqual({ phase: 'before', day: 0 });
  });

  it('is Day 1 on Dec 13 at midnight', () => {
    expect(getEventState(new Date(2026, 11, 13, 0, 0), cfg)).toEqual({ phase: 'active', day: 1 });
  });

  it('is Day 2 on Dec 14', () => {
    expect(getEventState(new Date(2026, 11, 14, 8, 0), cfg)).toEqual({ phase: 'active', day: 2 });
  });

  it('is Day 12 on Dec 24 (Christmas Eve)', () => {
    expect(getEventState(new Date(2026, 11, 24, 23, 59), cfg)).toEqual({ phase: 'active', day: 12 });
  });

  it('is "after" on Dec 25', () => {
    expect(getEventState(new Date(2026, 11, 25, 0, 0), cfg)).toEqual({ phase: 'after', day: 12 });
  });

  it('is "before" well ahead of the event', () => {
    expect(getEventState(new Date(2026, 10, 1), cfg).phase).toBe('before');
  });

  it('stays "after" on Nov 14 of the following year and switches to "nudge" on Nov 15', () => {
    expect(getEventState(new Date(2027, 10, 14, 23, 59), cfg)).toEqual({
      phase: 'after',
      day: 12,
    });
    expect(getEventState(new Date(2027, 10, 15, 0, 0), cfg)).toEqual({
      phase: 'nudge',
      day: 12,
    });
  });
});

describe('dateForDay', () => {
  it('maps Day 1 to Dec 13 and Day 12 to Dec 24', () => {
    expect(dateForDay(1, cfg).getDate()).toBe(13);
    const last = dateForDay(12, cfg);
    expect(last.getMonth()).toBe(11);
    expect(last.getDate()).toBe(24);
  });
});

describe('parseDateOverride', () => {
  it('parses a plain date at noon', () => {
    const d = parseDateOverride('?date=2026-12-15');
    expect(d).not.toBeNull();
    expect([d!.getFullYear(), d!.getMonth(), d!.getDate(), d!.getHours()]).toEqual([2026, 11, 15, 12]);
  });

  it('parses a date with a time', () => {
    const d = parseDateOverride('?date=2026-12-15T08:30');
    expect([d!.getHours(), d!.getMinutes()]).toEqual([8, 30]);
  });

  it('returns null when missing or invalid', () => {
    expect(parseDateOverride('')).toBeNull();
    expect(parseDateOverride('?date=nope')).toBeNull();
    expect(parseDateOverride('?date=2026-02-31')).toBeNull();
    expect(parseDateOverride('?date=2026-12-15T25:00')).toBeNull();
  });
});

describe('timeUntil', () => {
  it('breaks the remaining time into units', () => {
    const now = new Date(2026, 11, 10, 12, 0, 0);
    const target = new Date(2026, 11, 13, 0, 0, 0);
    expect(timeUntil(target, now)).toEqual({ days: 2, hours: 12, minutes: 0, seconds: 0 });
  });

  it('clamps at zero', () => {
    expect(timeUntil(new Date(2026, 0, 1), new Date(2026, 5, 1))).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });
});
