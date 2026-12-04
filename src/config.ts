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

export const APP_TITLE = 'Beer Advent';
