import { useRef } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { MAX_RATING, MIN_RATING, formatRating, roundToQuarter } from '../lib/ratings';

interface Props {
  /** Current rating, 0 to 5. Zero means not rated yet. Averages can be any value. */
  value: number;
  /** Set to make the stars editable. Leave out for a read-only display. */
  onChange?: (value: number) => void;
  /** Accessible name, e.g. "Your rating". */
  label: string;
  size?: 'sm' | 'lg';
}

const STARS = [0, 1, 2, 3, 4];

/**
 * Five stars in quarter steps. Drag or tap anywhere on the row to set it. The
 * arrow keys step by a quarter star.
 */
export function StarRating({ value, onChange, label, size = 'lg' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const interactive = onChange !== undefined;

  function valueAt(clientX: number): number {
    const stars = ref.current!.querySelectorAll<HTMLElement>('.star');
    const first = stars[0].getBoundingClientRect();
    const last = stars[stars.length - 1].getBoundingClientRect();
    const span = last.right - first.left;
    const fraction = span > 0 ? Math.min(Math.max((clientX - first.left) / span, 0), 1) : 0;
    const raw = roundToQuarter(fraction * MAX_RATING);
    return Math.min(MAX_RATING, Math.max(MIN_RATING, raw));
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!onChange) return;
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    onChange(valueAt(e.clientX));
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!onChange || !dragging.current) return;
    onChange(valueAt(e.clientX));
  }

  function endDrag() {
    dragging.current = false;
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (!onChange) return;
    const step = 0.25;
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(MAX_RATING, value + step);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.max(MIN_RATING, value - step);
    if (e.key === 'Home') next = MIN_RATING;
    if (e.key === 'End') next = MAX_RATING;
    if (next === null) return;
    e.preventDefault();
    onChange(next);
  }

  const valueText = value > 0 ? `${formatRating(value)} of 5 stars` : 'Not rated';

  return (
    <div
      ref={ref}
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={MAX_RATING}
      aria-valuenow={value}
      aria-valuetext={valueText}
      aria-readonly={!interactive}
      tabIndex={interactive ? 0 : -1}
      className={`stars stars--${size}${interactive ? ' stars--input' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
    >
      {STARS.map((i) => {
        const fill = Math.min(Math.max(value - i, 0), 1) * 100;
        return (
          <span key={i} className="star">
            <span className="star-empty">★</span>
            <span className="star-fill" style={{ width: `${fill}%` }}>
              ★
            </span>
          </span>
        );
      })}
    </div>
  );
}
