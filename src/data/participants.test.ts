import { describe, expect, it } from 'vitest';
import { PARTICIPANTS, beerFor } from './participants';

const base = { droppedOff: false, pickedUp: false };

describe('beerFor', () => {
  it('returns the beer when entered', () => {
    expect(beerFor({ ...base, number: 1, name: 'A', beer: 'Pale Ale' })).toBe('Pale Ale');
  });

  it('trims whitespace around the beer', () => {
    expect(beerFor({ ...base, number: 1, name: 'A', beer: '  IPA  ' })).toBe('IPA');
  });

  it('returns undefined when missing, blank, or the participant is unknown', () => {
    expect(beerFor({ ...base, number: 1, name: 'A' })).toBeUndefined();
    expect(beerFor({ ...base, number: 1, name: 'A', beer: '   ' })).toBeUndefined();
    expect(beerFor(undefined)).toBeUndefined();
  });
});

describe('PARTICIPANTS', () => {
  it('has 12 participants numbered 1 to 12', () => {
    expect(PARTICIPANTS.map((p) => p.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
});
