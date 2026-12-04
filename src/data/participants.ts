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
 */
export interface Participant {
  number: number;
  name: string;
  /** The beer this person sent in. Optional; shown in History once revealed. */
  beer?: string;
}

export const PARTICIPANTS: Participant[] = [
  { number: 1, name: 'Todd', beer: undefined },
  { number: 2, name: 'Matt', beer: undefined },
  { number: 3, name: 'Pete', beer: undefined },
  { number: 4, name: 'Mark', beer: undefined },
  { number: 5, name: 'Pips', beer: undefined },
  { number: 6, name: 'Ken', beer: undefined },
  { number: 7, name: 'Ben', beer: undefined },
  { number: 8, name: 'Jason U', beer: undefined },
  { number: 9, name: 'Dave', beer: undefined },
  { number: 10, name: 'Jason G', beer: undefined },
  { number: 11, name: 'Carolyn', beer: undefined },
  { number: 12, name: 'Randy', beer: undefined },
];

export function participantForDay(day: number): Participant | undefined {
  return PARTICIPANTS.find((p) => p.number === day);
}

/** The participant's beer, or undefined if it hasn't been entered (or is blank). */
export function beerFor(p: Participant | undefined): string | undefined {
  return p?.beer?.trim() || undefined;
}
