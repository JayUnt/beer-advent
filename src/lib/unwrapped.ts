import type { Participant } from '../data/participants';
import unwrappedDays from '../generated/unwrapped.json';

const AVAILABLE = new Set<number>(unwrappedDays);

export function hasUnwrappedPhoto(day: number, participant?: Participant): boolean {
  return Boolean(participant?.photoUrl) || AVAILABLE.has(day);
}

export function unwrappedPhotoUrl(day: number, participant?: Participant): string {
  if (participant?.photoUrl) return participant.photoUrl;
  return `${import.meta.env.BASE_URL}beers/unwrapped/${String(day).padStart(2, '0')}.jpg`;
}
