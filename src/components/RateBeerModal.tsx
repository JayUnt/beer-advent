import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  MAX_COMMENT_LENGTH,
  MAX_NAME_LENGTH,
  averageRating,
  formatRating,
  ratingBy,
  submitRating,
  validateRatingForm,
} from '../lib/ratings';
import { loadRaterName, saveRaterName } from '../lib/storage';
import type { Rating } from '../lib/sheet';
import { StarRating } from './StarRating';

interface Props {
  day: number;
  /** The person whose beer this is. */
  giver: string;
  beer?: string;
  /** Every rating for this day's beer. */
  ratings: Rating[];
  sheetUrl: string;
  /** Re-reads the sheet after a save so the list is current. */
  onSaved: () => Promise<void>;
  onClose: () => void;
}

export function RateBeerModal({ day, giver, beer, ratings, sheetUrl, onSaved, onClose }: Props) {
  const [name, setName] = useState(loadRaterName);
  const existing = ratingBy(ratings, day, name);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [comment, setComment] = useState(existing?.comment ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Typing a name that already rated this beer fills in that rating, so it can be updated.
  function changeName(value: string) {
    setName(value);
    const match = ratingBy(ratings, day, value);
    if (match) {
      setRating(match.rating);
      setComment(match.comment);
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const problem = validateRatingForm({ rating, name, comment });
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await submitRating(sheetUrl, { day, name, rating, comment });
      saveRaterName(name.trim());
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
      setSaving(false);
    }
  }

  const average = averageRating(ratings);
  const myName = name.trim().toLowerCase();

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`Rate beer #${day}`} onClick={onClose}>
      <div className="rate-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rate-modal-head">
          <div>
            <div className="rate-modal-title">
              Beer #{day} · {giver}
            </div>
            {beer && <div className="rate-modal-beer">{beer}</div>}
          </div>
          <button type="button" className="photo-modal-close" onClick={onClose} aria-label="Close ratings">
            ×
          </button>
        </div>

        <div className="rate-scroll">
          <section className="rate-summary">
            {average !== undefined ? (
              <>
                <StarRating value={average} label="Average rating" size="sm" />
                <span className="rate-summary-text">
                  {formatRating(average)} · {ratings.length} {ratings.length === 1 ? 'rating' : 'ratings'}
                </span>
              </>
            ) : (
              <span className="rate-summary-text">No ratings yet. Be the first!</span>
            )}
          </section>

          {ratings.length > 0 && (
            <ul className="rate-list">
              {ratings.map((r) => (
                <li key={r.name.toLowerCase()} className="rate-item">
                  <div className="rate-item-head">
                    <span className="rate-item-name">
                      {r.name}
                      {r.name.trim().toLowerCase() === myName && <span className="rate-item-you"> (you)</span>}
                    </span>
                    <span className="rate-item-score">{formatRating(r.rating)}</span>
                  </div>
                  <StarRating value={r.rating} label={`${r.name}'s rating`} size="sm" />
                  {r.comment && <p className="rate-item-comment">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}

          <form className="rate-form" onSubmit={save}>
            <h3 className="rate-form-title">{existing ? 'Update your rating' : 'Rate this beer'}</h3>

            <label className="rate-field">
              <span className="rate-label">Your name</span>
              <input
                className="rate-input"
                type="text"
                value={name}
                maxLength={MAX_NAME_LENGTH}
                autoComplete="name"
                placeholder="e.g. Todd"
                onChange={(e) => changeName(e.target.value)}
              />
            </label>

            <div className="rate-field">
              <span className="rate-label">Rating</span>
              <StarRating value={rating} onChange={setRating} label="Your rating" />
              <span className="rate-hint">{rating > 0 ? `${formatRating(rating)} of 5` : 'Tap or drag to rate'}</span>
            </div>

            <label className="rate-field">
              <span className="rate-label">Comment (optional)</span>
              <textarea
                className="rate-input rate-textarea"
                value={comment}
                maxLength={MAX_COMMENT_LENGTH}
                rows={3}
                placeholder="What did you think?"
                onChange={(e) => setComment(e.target.value)}
              />
              <span className="rate-hint">
                {comment.length}/{MAX_COMMENT_LENGTH}
              </span>
            </label>

            {error && <p className="rate-error" role="alert">{error}</p>}

            <button type="submit" className="rate-submit" disabled={saving}>
              {saving ? 'Saving…' : existing ? 'Update rating' : 'Save rating'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
