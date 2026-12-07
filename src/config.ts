/**
 * Event settings. Edit these to change when the calendar runs.
 *
 * Day 1 is START_MONTH/START_DAY of YEAR. Each following day unlocks the next
 * calendar day, for TOTAL_DAYS days. With the defaults below, Day 1 is
 * Dec 13 and Day 12 is Dec 24 (Christmas Eve).
 */
export interface EventConfig {
  year: number;
  /** 1-12 */
  startMonth: number;
  startDay: number;
  totalDays: number;
}

export const EVENT: EventConfig = {
  year: 2026,
  startMonth: 12,
  startDay: 13,
  totalDays: 12,
};

/**
 * Secondary dates shown on the pre-event screen (the countdown to the start
 * date is always shown). Use `YYYY-MM-DD`.
 *
 * - `dropoffDeadline`: last day to drop off beer (the whole day counts).
 * - `pickupDate`: the day beers are ready to pick up. Leave undefined until you
 *   know it; the screen switches to "Ready to pick up" when that day arrives.
 */
export interface PrepConfig {
  dropoffDeadline?: string;
  pickupDate?: string;
}

/**
 * Fallback values, used only if the sheet can't be read. Normally the dates
 * come from the Google Sheet (see README).
 */
export const PREP: PrepConfig = {
  dropoffDeadline: '2026-12-07',
  pickupDate: undefined,
};

/**
 * Apps Script web app URL that serves the Google Sheet (see README).
 * Leave empty to use the data bundled in this file.
 */
export const SHEET_URL = 'https://script.google.com/macros/s/AKfycbxQ2OU9FHTfaD17Visnas3BRcYe63jGFm3IgsG6sMFbTjghV1ZhsAAr_I7V5EocuOEH_A/exec';

export const APP_TITLE = 'Beer Advent';
