import { EVENT, type EventConfig, type PrepConfig } from '../config';
import type { Participant } from '../data/participants';
import { eventStart, timeUntil } from '../lib/dates';
import { getPrepStatus } from '../lib/prep';
import { PrepStatusCard } from './PrepStatusCard';
import { Snow } from './Snow';

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <div className="count-unit">
      <span className="count-value">{String(value).padStart(2, '0')}</span>
      <span className="count-label">{label}</span>
    </div>
  );
}

function BeerMug() {
  return (
    <svg className="mug" viewBox="0 0 120 130" role="img" aria-label="Beer mug">
      <g className="mug-bubbles">
        <circle cx="42" cy="95" r="3" />
        <circle cx="60" cy="100" r="2.5" />
        <circle cx="76" cy="92" r="3" />
        <circle cx="52" cy="80" r="2" />
        <circle cx="68" cy="78" r="2.5" />
      </g>
      <rect x="22" y="34" width="68" height="84" rx="10" className="mug-glass" />
      <rect x="22" y="52" width="68" height="66" rx="8" className="mug-beer" />
      <path d="M90 50h10a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12H90" className="mug-handle" />
      <g className="mug-foam">
        <circle cx="34" cy="34" r="13" />
        <circle cx="52" cy="28" r="15" />
        <circle cx="72" cy="30" r="14" />
        <circle cx="84" cy="38" r="10" />
        <rect x="22" y="34" width="68" height="14" rx="6" />
      </g>
    </svg>
  );
}

interface Props {
  now: Date;
  event: EventConfig;
  participants: Participant[];
  prep: PrepConfig;
}

export function Countdown({ now, event, participants, prep }: Props) {
  const start = eventStart(event);
  const t = timeUntil(start, now);
  const startLabel = start.toLocaleDateString(undefined, { month: 'long', day: 'numeric' });

  return (
    <main className="screen splash">
      <Snow />
      <BeerMug />
      <h1 className="title" data-dev-tap>
        Beer <span>Advent</span>
      </h1>
      <p className="tagline">
        {EVENT.totalDays} friends. {EVENT.totalDays} beers. {EVENT.totalDays} days.
      </p>

      <div className="countdown" role="timer" aria-live="off">
        <Unit value={t.days} label="days" />
        <Unit value={t.hours} label="hrs" />
        <Unit value={t.minutes} label="min" />
        <Unit value={t.seconds} label="sec" />
      </div>
      <p className="subtle">Day 1 unlocks on {startLabel}</p>

      <PrepStatusCard status={getPrepStatus(now, participants, prep)} />

      <div className="locked-grid" aria-hidden="true">
        {Array.from({ length: EVENT.totalDays }, (_, i) => (
          <div key={i} className="locked-tile">
            <span>{i + 1}</span>
          </div>
        ))}
      </div>
    </main>
  );
}
