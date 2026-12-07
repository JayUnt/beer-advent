import { PREP, type PrepConfig } from '../config';
import { PARTICIPANTS, type Participant } from '../data/participants';
import { parseLocalDate } from './dates';

/**
 * Which pre-event message to show:
 * - dropoff: collecting beers
 * - preparing: every beer is in, orders are being prepared
 * - pickup: the pickup date has arrived
 */
export type PrepStage = 'dropoff' | 'preparing' | 'pickup';

export interface PrepStatus {
  stage: PrepStage;
  total: number;
  droppedOff: number;
  pickedUp: number;
  /** Local midnight of the deadline day, if configured. */
  dropoffDeadline: Date | null;
  /** True once the whole deadline day is over. */
  deadlinePassed: boolean;
  /** Local midnight of the pickup day, if configured. */
  pickupDate: Date | null;
}

export function getPrepStatus(
  now: Date,
  participants: Participant[] = PARTICIPANTS,
  cfg: PrepConfig = PREP,
): PrepStatus {
  const total = participants.length;
  const droppedOff = participants.filter((p) => p.droppedOff).length;
  const pickedUp = participants.filter((p) => p.pickedUp).length;
  const dropoffDeadline = cfg.dropoffDeadline ? parseLocalDate(cfg.dropoffDeadline) : null;
  const pickupDate = cfg.pickupDate ? parseLocalDate(cfg.pickupDate) : null;
  const deadlinePassed = dropoffDeadline
    ? now.getTime() >=
      new Date(
        dropoffDeadline.getFullYear(),
        dropoffDeadline.getMonth(),
        dropoffDeadline.getDate() + 1,
      ).getTime()
    : false;

  let stage: PrepStage = 'dropoff';
  if (pickupDate && now.getTime() >= pickupDate.getTime()) {
    stage = 'pickup';
  } else if (total > 0 && droppedOff >= total) {
    stage = 'preparing';
  }

  return {
    stage,
    total,
    droppedOff,
    pickedUp,
    dropoffDeadline,
    deadlinePassed,
    pickupDate,
  };
}
