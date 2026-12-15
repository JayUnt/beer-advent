import { describe, expect, it } from 'vitest';
import type { Rating } from './sheet';
import {
  averageRating,
  formatRating,
  isQuarterRating,
  ratingBy,
  ratingsForDay,
  roundToQuarter,
  validateRatingForm,
} from './ratings';

const all: Rating[] = [
  { day: 1, name: 'Todd', rating: 4, comment: 'Great' },
  { day: 1, name: 'Matt', rating: 3.25, comment: '' },
  { day: 2, name: 'Todd', rating: 5, comment: 'Again' },
];

describe('isQuarterRating', () => {
  it('accepts 0.25 to 5 in quarter steps', () => {
    for (const v of [0.25, 0.5, 0.75, 1, 4.25, 5]) expect(isQuarterRating(v)).toBe(true);
  });

  it('rejects out-of-range and off-step values', () => {
    for (const v of [0, 0.1, 0.3, 4.6, 5.25, -1, NaN]) expect(isQuarterRating(v)).toBe(false);
  });
});

describe('roundToQuarter', () => {
  it('rounds to the nearest quarter star', () => {
    expect(roundToQuarter(3.1)).toBe(3);
    expect(roundToQuarter(3.2)).toBe(3.25);
    expect(roundToQuarter(4.9)).toBe(5);
  });
});

describe('validateRatingForm', () => {
  const ok = { rating: 4, name: 'Todd', comment: '' };

  it('passes a complete form', () => {
    expect(validateRatingForm(ok)).toBeNull();
  });

  it('asks for a rating', () => {
    expect(validateRatingForm({ ...ok, rating: 0 })).toMatch(/rating/i);
  });

  it('asks for a name', () => {
    expect(validateRatingForm({ ...ok, name: '   ' })).toMatch(/name/i);
  });

  it('caps the name and comment lengths', () => {
    expect(validateRatingForm({ ...ok, name: 'x'.repeat(31) })).toMatch(/30/);
    expect(validateRatingForm({ ...ok, comment: 'x'.repeat(501) })).toMatch(/500/);
  });
});

describe('averageRating', () => {
  it('averages the ratings', () => {
    expect(averageRating(all.slice(0, 2))).toBeCloseTo(3.625);
  });

  it('is undefined with no ratings', () => {
    expect(averageRating([])).toBeUndefined();
  });
});

describe('ratingsForDay and ratingBy', () => {
  it('filters to one day', () => {
    expect(ratingsForDay(all, 1).map((r) => r.name)).toEqual(['Todd', 'Matt']);
  });

  it('finds a person’s rating for a day, ignoring case and spaces', () => {
    expect(ratingBy(all, 1, '  todd ')?.rating).toBe(4);
    expect(ratingBy(all, 2, 'Matt')).toBeUndefined();
    expect(ratingBy(all, 1, '')).toBeUndefined();
  });
});

describe('formatRating', () => {
  it('drops trailing zeros and keeps two decimals', () => {
    expect(formatRating(4)).toBe('4');
    expect(formatRating(4.5)).toBe('4.5');
    expect(formatRating(4.25)).toBe('4.25');
    expect(formatRating(4.1666)).toBe('4.17');
  });
});
