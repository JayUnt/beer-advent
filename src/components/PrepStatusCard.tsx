import type { PrepStatus } from '../lib/prep';

function formatDay(d: Date): string {
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function Progress({ value, total, label }: { value: number; total: number; label: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="prep-progress">
      <div
        className="prep-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={value}
        aria-label={label}
      >
        <div className="prep-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <p className="prep-count">
        <strong>{value}</strong> of {total} {label}
      </p>
    </div>
  );
}

/** Secondary pre-event info: drop-off progress, preparing message, or pick-up. */
export function PrepStatusCard({ status }: { status: PrepStatus }) {
  const {
    stage,
    total,
    droppedOff,
    pickedUp,
    dropoffDeadline,
    deadlinePassed,
    pickupDate,
  } = status;

  const pickupNote =
    pickupDate && stage !== 'pickup' ? (
      <p className="prep-note">Pick-up opens {formatDay(pickupDate)}</p>
    ) : null;

  if (stage === 'pickup') {
    return (
      <section className="prep prep--pickup" aria-label="Pick up">
        <h2 className="prep-title">🎁 Ready to pick up!</h2>
        <Progress value={pickedUp} total={total} label="beers picked up" />
      </section>
    );
  }

  if (stage === 'preparing') {
    return (
      <section className="prep prep--preparing" aria-label="Preparing orders">
        <h2 className="prep-title">📦 All {total} beers are in!</h2>
        <p className="prep-text">Your orders are being prepared.</p>
        {pickupNote}
      </section>
    );
  }

  return (
    <section className="prep" aria-label="Drop off">
      <h2 className="prep-title">🍻 Beer drop-off</h2>
      {dropoffDeadline && (
        <p className="prep-text">
          {deadlinePassed ? 'Deadline was ' : 'Drop off your beer by '}
          <strong>{formatDay(dropoffDeadline)}</strong>
        </p>
      )}
      <Progress value={droppedOff} total={total} label="beers dropped off" />
      {pickupNote}
    </section>
  );
}
