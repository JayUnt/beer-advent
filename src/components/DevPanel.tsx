import { useState } from 'react';
import { currentOverride } from '../lib/dates';

function toInputDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Preview helper. Opened by tapping the app title 5 times quickly, or via the
 * banner shown when a `?date=` override is active. Reloads the page with the
 * chosen date.
 */
export function DevPanel({ onClose }: { onClose: () => void }) {
  const override = currentOverride();
  const [value, setValue] = useState(toInputDate(override ?? new Date()));

  function apply() {
    window.location.search = `?date=${value}`;
  }

  function reset() {
    window.location.search = '';
  }

  return (
    <div className="dev-panel" role="dialog" aria-label="Preview date">
      <strong>Preview date</strong>
      <input type="date" value={value} onChange={(e) => setValue(e.target.value)} />
      <div className="dev-actions">
        <button type="button" onClick={apply} disabled={!value}>
          Preview
        </button>
        <button type="button" onClick={reset}>
          Real date
        </button>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
