import { describe, expect, it } from 'vitest';
import type { PrepConfig } from '../config';
import type { Participant } from '../data/participants';
import { parseLocalDate } from './dates';
import { getPrepStatus } from './prep';

function people(n: number, patch: (i: number) => Partial<Participant> = () => ({})): Participant[] {
  return Array.from({ length: n }, (_, i) => ({
    number: i + 1,
    name: `P${i + 1}`,
    droppedOff: false,
    pickedUp: false,
    ...patch(i),
  }));
}

const cfg: PrepConfig = { dropoffDeadline: '2026-12-07', pickupDate: '2026-12-11' };
const noon = (day: number) => new Date(2026, 11, day, 12, 0);

describe('parseLocalDate', () => {
  it('parses YYYY-MM-DD as local midnight', () => {
    const d = parseLocalDate('2026-12-07')!;
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 11, 7, 0]);
  });

  it('rejects invalid values', () => {
    expect(parseLocalDate('nope')).toBeNull();
    expect(parseLocalDate('2026-02-31')).toBeNull();
    expect(parseLocalDate('2026-12-07T10:00')).toBeNull();
  });
});

describe('getPrepStatus', () => {
  it('counts dropped-off and picked-up beers', () => {
    const s = getPrepStatus(
      noon(6),
      people(12, (i) => ({ droppedOff: i < 5, pickedUp: i < 2 })),
      cfg,
    );
    expect([s.total, s.droppedOff, s.pickedUp]).toEqual([12, 5, 2]);
  });

  it('is in the dropoff stage until every beer is in', () => {
    const s = getPrepStatus(noon(6), people(12, (i) => ({ droppedOff: i < 11 })), cfg);
    expect(s.stage).toBe('dropoff');
  });

  it('moves to "preparing" once all beers are dropped off', () => {
    const s = getPrepStatus(noon(6), people(12, () => ({ droppedOff: true })), cfg);
    expect(s.stage).toBe('preparing');
  });

  it('stays in "preparing" when there is no pickup date yet', () => {
    const s = getPrepStatus(
      noon(12),
      people(12, () => ({ droppedOff: true })),
      { dropoffDeadline: '2026-12-07' },
    );
    expect(s.stage).toBe('preparing');
    expect(s.pickupDate).toBeNull();
  });

  it('moves to "pickup" on the pickup date, not before', () => {
    const all = people(12, () => ({ droppedOff: true }));
    expect(getPrepStatus(new Date(2026, 11, 10, 23, 59), all, cfg).stage).toBe('preparing');
    expect(getPrepStatus(new Date(2026, 11, 11, 0, 0), all, cfg).stage).toBe('pickup');
  });

  it('pickup takes priority even if some beers are missing', () => {
    const s = getPrepStatus(noon(11), people(12, (i) => ({ droppedOff: i < 10 })), cfg);
    expect(s.stage).toBe('pickup');
  });

  it('treats the whole deadline day as on time', () => {
    const none = people(12);
    expect(getPrepStatus(new Date(2026, 11, 7, 23, 59), none, cfg).deadlinePassed).toBe(false);
    expect(getPrepStatus(new Date(2026, 11, 8, 0, 0), none, cfg).deadlinePassed).toBe(true);
  });

  it('handles missing dates and an empty list', () => {
    const s = getPrepStatus(noon(6), [], {});
    expect(s).toMatchObject({ stage: 'dropoff', total: 0, dropoffDeadline: null, deadlinePassed: false });
  });
});
