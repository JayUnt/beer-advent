import unwrappedDays from '../generated/unwrapped.json';

const AVAILABLE = new Set<number>(unwrappedDays);

export function hasUnwrappedPhoto(day: number): boolean {
  return AVAILABLE.has(day);
}

export function unwrappedPhotoUrl(day: number): string {
  return `${import.meta.env.BASE_URL}beers/unwrapped/${String(day).padStart(2, '0')}.jpg`;
}
