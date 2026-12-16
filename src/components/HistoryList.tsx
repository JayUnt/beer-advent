import { EVENT, type EventConfig } from '../config';
import { beerFor, type Participant } from '../data/participants';
import { dateForDay } from '../lib/dates';
import { formatRating, ratingBy, ratingsForDay } from '../lib/ratings';
import type { Rating } from '../lib/sheet';
import { loadRaterName } from '../lib/storage';
import { hasUnwrappedPhoto } from '../lib/unwrapped';

interface Props {
  /** Current day number (1..totalDays). */
  currentDay: number;
  /** Whether the event is over, so today's entry no longer needs scratching. */
  eventOver: boolean;
  revealed: number[];
  onSelectToday: () => void;
  onViewPhoto: (day: number) => void;
  /** Opens the rating sheet for a revealed day. */
  onRate: (day: number) => void;
  event: EventConfig;
  participants: Participant[];
  ratings: Rating[];
}

export function HistoryList({
  currentDay,
  eventOver,
  revealed,
  onSelectToday,
  onViewPhoto,
  onRate,
  event,
  participants,
  ratings,
}: Props) {
  const raterName = loadRaterName();
  return (
    <main className="screen list-screen">
      <h2 className="screen-title">History</h2>
      <ol className="history">
        {Array.from({ length: EVENT.totalDays }, (_, i) => i + 1).map((day) => {
          const date = dateForDay(day, event).toLocaleDateString(undefined, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          });
          const person = participants.find((p) => p.number === day);
          const beer = beerFor(person);
          const dayRatings = ratingsForDay(ratings, day);
          const myRating = ratingBy(dayRatings, day, raterName);
          const isToday = !eventOver && day === currentDay;
          const isFuture = day > currentDay;
          const isPast = !isFuture && !isToday;
          const showName = isPast || (isToday && revealed.includes(day));

          let state = 'locked';
          if (isToday) state = 'today';
          else if (isPast) state = 'past';

          const content = (
            <>
              <span className="h-day">{day}</span>
              <span className="h-main">
                <span className="h-name">
                  {showName ? person?.name : isToday ? '???' : 'Locked'}
                </span>
                {showName && beer && <span className="h-beer">{beer}</span>}
                {showName && myRating && (
                  <span className="h-your-rating">Your rating: ★ {formatRating(myRating.rating)}</span>
                )}
                <span className="h-date">{date}</span>
              </span>
              <span className="h-end">
                {showName ? (
                  <span className="h-actions">
                    {hasUnwrappedPhoto(day, person) && (
                      <button type="button" className="h-photo-btn" onClick={() => onViewPhoto(day)}>
                        📷 Photo
                      </button>
                    )}
                    <button type="button" className="h-photo-btn" onClick={() => onRate(day)}>
                      ★ Rate{dayRatings.length > 0 ? ` (${dayRatings.length})` : ''}
                    </button>
                  </span>
                ) : isToday ? (
                  'Scratch me'
                ) : (
                  '🔒'
                )}
              </span>
            </>
          );

          return (
            <li key={day} className={`h-row h-row--${state}`}>
              {isToday && !revealed.includes(day) ? (
                <button type="button" className="h-button" onClick={onSelectToday}>
                  {content}
                </button>
              ) : (
                <div className="h-button">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </main>
  );
}
