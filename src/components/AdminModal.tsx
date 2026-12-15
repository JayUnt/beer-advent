import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { Participant } from '../data/participants';
import { resizePhotoToBase64, submitAdminUpdate, type ResizedPhoto } from '../lib/admin';
import { hasUnwrappedPhoto, unwrappedPhotoUrl } from '../lib/unwrapped';

const PIN_STORAGE_KEY = 'beer-advent:admin-pin';

interface Props {
  participants: Participant[];
  defaultDay: number;
  sheetUrl: string;
  onSaved: () => Promise<void>;
  onOpenDevPanel: () => void;
  onClose: () => void;
}

function loadPin(): string {
  try {
    return sessionStorage.getItem(PIN_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function savePin(pin: string): void {
  try {
    sessionStorage.setItem(PIN_STORAGE_KEY, pin);
  } catch {
    // Ignore storage errors.
  }
}

export function AdminModal({
  participants,
  defaultDay,
  sheetUrl,
  onSaved,
  onOpenDevPanel,
  onClose,
}: Props) {
  const initialDay = participants.some((p) => p.number === defaultDay)
    ? defaultDay
    : (participants[0]?.number ?? 1);

  const [pin, setPin] = useState(loadPin);
  const [day, setDay] = useState(initialDay);
  const selected = participants.find((p) => p.number === day);

  const [brewery, setBrewery] = useState(selected?.brewery ?? '');
  const [beer, setBeer] = useState(selected?.beerName ?? '');
  const [pickedPhoto, setPickedPhoto] = useState<ResizedPhoto | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function selectDay(nextDay: number) {
    setDay(nextDay);
    const p = participants.find((item) => item.number === nextDay);
    setBrewery(p?.brewery ?? '');
    setBeer(p?.beerName ?? '');
    setPickedPhoto(null);
    setError(null);
    setStatus(null);
  }

  async function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setStatus(null);
    try {
      const resized = await resizePhotoToBase64(file);
      setPickedPhoto(resized);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process that photo.');
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!pin.trim()) {
      setError('Enter your admin PIN.');
      return;
    }
    setSaving(true);
    setError(null);
    setStatus(null);
    try {
      await submitAdminUpdate(sheetUrl, {
        pin,
        day,
        brewery,
        beer,
        photoBase64: pickedPhoto?.base64,
      });
      savePin(pin.trim());
      await onSaved();
      setPickedPhoto(null);
      setStatus(`Saved Day ${day}!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  }

  const existingPhotoUrl = hasUnwrappedPhoto(day, selected)
    ? unwrappedPhotoUrl(day, selected)
    : undefined;
  const previewSrc = pickedPhoto?.previewUrl ?? existingPhotoUrl;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Admin"
      onClick={onClose}
    >
      <div className="rate-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rate-modal-head">
          <div>
            <div className="rate-modal-title">Admin</div>
            <div className="rate-modal-beer">Update beer info &amp; unwrapped photo</div>
          </div>
          <button
            type="button"
            className="photo-modal-close"
            onClick={onClose}
            aria-label="Close admin"
          >
            ×
          </button>
        </div>

        <div className="rate-scroll">
          <form className="admin-form" onSubmit={onSubmit}>
            <label className="rate-field">
              <span className="rate-label">Admin PIN</span>
              <input
                className="rate-input"
                type="password"
                inputMode="numeric"
                value={pin}
                placeholder="Enter PIN"
                autoComplete="current-password"
                onChange={(e) => setPin(e.target.value)}
              />
            </label>

            <label className="rate-field">
              <span className="rate-label">Day</span>
              <select
                className="rate-input"
                value={day}
                onChange={(e) => selectDay(Number(e.target.value))}
              >
                {participants.map((p) => (
                  <option key={p.number} value={p.number}>
                    Day {p.number} · {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="rate-field">
              <span className="rate-label">Brewery</span>
              <input
                className="rate-input"
                type="text"
                value={brewery}
                placeholder="e.g. Zero Gravity"
                onChange={(e) => setBrewery(e.target.value)}
              />
            </label>

            <label className="rate-field">
              <span className="rate-label">Beer</span>
              <input
                className="rate-input"
                type="text"
                value={beer}
                placeholder="e.g. Cone Head Haze"
                onChange={(e) => setBeer(e.target.value)}
              />
            </label>

            <div className="rate-field">
              <span className="rate-label">Unwrapped beer photo</span>
              <label className="admin-file-btn">
                <span>{pickedPhoto ? 'Change selected photo' : '📷 Choose or take photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="admin-file-input"
                  onChange={onFileChange}
                />
              </label>
              {previewSrc && (
                <img
                  src={previewSrc}
                  alt={`Day ${day} preview`}
                  className="admin-photo-preview"
                />
              )}
            </div>

            {error && (
              <p className="rate-error" role="alert">
                {error}
              </p>
            )}
            {status && <p className="admin-status">{status}</p>}

            <button type="submit" className="rate-submit" disabled={saving}>
              {saving ? 'Saving…' : `Save Day ${day}`}
            </button>
          </form>

          <div className="admin-footer">
            <button
              type="button"
              className="admin-secondary-btn"
              onClick={() => {
                onClose();
                onOpenDevPanel();
              }}
            >
              Preview another date
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
