import { useEffect } from 'react';
import type { Participant } from '../data/participants';
import { unwrappedPhotoUrl } from '../lib/unwrapped';

interface Props {
  day: number;
  name?: string;
  beer?: string;
  participant?: Participant;
  onClose: () => void;
}

export function BeerPhotoModal({ day, name, beer, participant, onClose }: Props) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Beer #${day} photo`}
      onClick={onClose}
    >
      <div className="photo-modal" onClick={(e) => e.stopPropagation()}>
        <div className="photo-modal-head">
          <div>
            <div className="photo-modal-title">
              Beer #{day}
              {name ? ` · ${name}` : ''}
            </div>
            {beer && <div className="photo-modal-beer">{beer}</div>}
          </div>
          <button
            type="button"
            className="photo-modal-close"
            onClick={onClose}
            aria-label="Close photo"
          >
            ×
          </button>
        </div>
        <img
          src={unwrappedPhotoUrl(day, participant)}
          alt={`Unwrapped beer #${day}${beer ? ` — ${beer}` : ''}`}
          className="photo-modal-img"
        />
      </div>
    </div>
  );
}
