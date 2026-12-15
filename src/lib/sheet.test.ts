import { describe, expect, it } from 'vitest';
import { EVENT } from '../config';
import { parseSheetPayload } from './sheet';

// Shaped like the endpoint output (dates come from the Reality column).
const payload = {
  participants: [
    { number: 1, name: 'Todd', droppedOff: true, pickedUp: false },
    { number: 2, name: 'Matt', droppedOff: false, pickedUp: false },
    { number: 3, name: 'Pete', droppedOff: true, pickedUp: false, beer: '  Sierra Nevada  ' },
  ],
  dates: {
    dropoffDeadline: '2026-12-07',
    pickupDate: null,
    firstBeer: '2026-12-13',
    lastBeer: '2026-12-24',
  },
};

describe('parseSheetPayload', () => {
  it('maps participants, flags, and beers', () => {
    const data = parseSheetPayload(payload)!;
    expect(data.participants).toEqual([
      { number: 1, name: 'Todd', droppedOff: true, pickedUp: false, beer: undefined },
      { number: 2, name: 'Matt', droppedOff: false, pickedUp: false, beer: undefined },
      { number: 3, name: 'Pete', droppedOff: true, pickedUp: false, beer: 'Sierra Nevada' },
    ]);
  });

  it('takes the start date from First Beer and the length from First through Last Beer', () => {
    const { event } = parseSheetPayload(payload)!;
    expect([event.year, event.startMonth, event.startDay, event.totalDays]).toEqual([
      2026, 12, 13, 12,
    ]);
  });

  it('uses a shorter run when Last Beer is closer', () => {
    const { event } = parseSheetPayload({
      ...payload,
      dates: { firstBeer: '2026-12-13', lastBeer: '2026-12-15' },
    })!;
    expect(event.totalDays).toBe(3);
  });

  it('maps prep dates, treating null as unset', () => {
    const { prep } = parseSheetPayload(payload)!;
    expect(prep).toEqual({ dropoffDeadline: '2026-12-07', pickupDate: undefined });
  });

  it('sets pickupDate when Ready To Pick Up has a date', () => {
    const { prep } = parseSheetPayload({
      ...payload,
      dates: { ...payload.dates, pickupDate: '2026-12-17' },
    })!;
    expect(prep.pickupDate).toBe('2026-12-17');
  });

  it('falls back to the bundled event when First Beer is missing', () => {
    const { event } = parseSheetPayload({ ...payload, dates: {} })!;
    expect(event).toEqual(EVENT);
  });

  it('ignores invalid date strings', () => {
    const data = parseSheetPayload({
      ...payload,
      dates: { dropoffDeadline: '12/7', firstBeer: 'x' },
    })!;
    expect(data.prep.dropoffDeadline).toBeUndefined();
    expect(data.event).toEqual(EVENT);
  });

  it('reads ratings and skips malformed rows', () => {
    const data = parseSheetPayload({
      ...payload,
      ratings: [
        { day: 1, name: ' Todd ', rating: 4.25, comment: ' Nice ' },
        { day: 1, name: 'Matt', rating: 3.1, comment: '' },
        { day: 1.5, name: 'Pete', rating: 2, comment: '' },
        { day: 2, name: '', rating: 5, comment: '' },
        { day: 2, name: 'Ken', rating: 5 },
      ],
    })!;
    expect(data.ratings).toEqual([
      { day: 1, name: 'Todd', rating: 4.25, comment: 'Nice' },
      { day: 2, name: 'Ken', rating: 5, comment: '' },
    ]);
  });

  it('treats a payload without ratings as having none', () => {
    expect(parseSheetPayload(payload)!.ratings).toEqual([]);
  });

  it('rejects payloads that are not usable', () => {
    expect(parseSheetPayload(null)).toBeNull();
    expect(parseSheetPayload({ error: 'Missing headers' })).toBeNull();
    expect(parseSheetPayload({ participants: [] })).toBeNull();
    expect(parseSheetPayload({ participants: [{ number: 0, name: 'A' }] })).toBeNull();
    expect(parseSheetPayload({ participants: [{ number: 1, name: '  ' }] })).toBeNull();
  });
});
