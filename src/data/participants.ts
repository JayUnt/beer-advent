/**
 * The 12 participants. `number` is the number written on top of each wrapped
 * beer, which is also the giver's number.
 *
 * On Day N everyone opens the beer from giver #N, so the Day N reveal shows
 * the name of participant #N.
 */
export interface Participant {
  number: number;
  name: string;
}

export const PARTICIPANTS: Participant[] = [
  { number: 1, name: 'Todd' },
  { number: 2, name: 'Matt' },
  { number: 3, name: 'Pete' },
  { number: 4, name: 'Mark' },
  { number: 5, name: 'Pips' },
  { number: 6, name: 'Ken' },
  { number: 7, name: 'Ben' },
  { number: 8, name: 'Jason U' },
  { number: 9, name: 'Dave' },
  { number: 10, name: 'Jason G' },
  { number: 11, name: 'Carolyn' },
  { number: 12, name: 'Randy' },
];

export function participantForDay(day: number): Participant | undefined {
  return PARTICIPANTS.find((p) => p.number === day);
}
