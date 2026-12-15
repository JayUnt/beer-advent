/**
 * The 12 participants. `number` is the number written on top of each wrapped
 * beer, which is also the giver's number.
 *
 * On Day N everyone opens the beer from giver #N, so the Day N reveal shows
 * the name of participant #N.
 *
 * To record the beer someone sent in, add a `beer` field to their entry, e.g.
 *   { number: 1, name: 'Todd', beer: 'Sierra Nevada Pale Ale' },
 * Until you do, the History list just omits the beer line for that person.
 *
 * To track the pre-event steps, add `droppedOff: true` once someone has dropped
 * off their beer, and `pickedUp: true` once they've picked it up, e.g.
 *   { number: 1, name: 'Todd', droppedOff: true, pickedUp: true },
 */
export interface Participant {
  number: number;
  name: string;
  /** The beer this person sent in (e.g. "Zero Gravity · Cone Head Haze"). Optional. */
  beer?: string;
  /** Separate brewery name from the sheet, used by the admin screen. */
  brewery?: string;
  /** Separate beer name from the sheet, used by the admin screen. */
  beerName?: string;
  /** Direct URL to the unwrapped beer photo (e.g. uploaded to Drive via Admin). */
  photoUrl?: string;
  /** Set to true once this person has dropped off their beer. */
  droppedOff: boolean;
  /** Set to true once this person has picked up their beer. */
  pickedUp: boolean;
}

export const PARTICIPANTS: Participant[] = [
  { number: 1, name: 'Todd', beer: undefined, droppedOff: false, pickedUp: false },
  { number: 2, name: 'Matt', beer: undefined, droppedOff: false, pickedUp: false },
  { number: 3, name: 'Pete', beer: undefined, droppedOff: false, pickedUp: false },
  { number: 4, name: 'Mark', beer: undefined, droppedOff: false, pickedUp: false },
  { number: 5, name: 'Pips', beer: undefined, droppedOff: false, pickedUp: false },
  { number: 6, name: 'Ken', beer: undefined, droppedOff: false, pickedUp: false },
  { number: 7, name: 'Ben', beer: undefined, droppedOff: false, pickedUp: false },
  { number: 8, name: 'Jason U', beer: undefined, droppedOff: false, pickedUp: false },
  { number: 9, name: 'Dave', beer: undefined, droppedOff: false, pickedUp: false },
  { number: 10, name: 'Jason G', beer: undefined, droppedOff: false, pickedUp: false },
  { number: 11, name: 'Carolyn', beer: undefined, droppedOff: false, pickedUp: false },
  { number: 12, name: 'Randy', beer: undefined, droppedOff: false, pickedUp: false },
];

export function participantForDay(
  day: number,
  list: Participant[] = PARTICIPANTS,
): Participant | undefined {
  return list.find((p) => p.number === day);
}

/** The participant's beer, or undefined if it hasn't been entered (or is blank). */
export function beerFor(p: Participant | undefined): string | undefined {
  return p?.beer?.trim() || undefined;
}
