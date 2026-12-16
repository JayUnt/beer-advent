import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Confetti } from './Confetti';

/** Fraction of the card that must be scratched before auto-revealing. */
const REVEAL_THRESHOLD = 0.55;
const BRUSH_RADIUS = 26;

interface Props {
  day: number;
  /** Giver number (written on the beer). */
  number: number;
  name: string;
  /** Whether this day was already revealed in a previous visit. */
  revealed: boolean;
  onReveal: () => void;
  hasPhoto?: boolean;
  onViewPhoto?: () => void;
  /** Opens the rating sheet. Only shown once the beer is revealed. */
  onRate?: () => void;
  ratingCount?: number;
}

function paintCover(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#b9c0c9');
  grad.addColorStop(0.35, '#e9edf2');
  grad.addColorStop(0.6, '#9aa3ae');
  grad.addColorStop(1, '#d6dbe2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Speckle texture so it looks like a scratch-off coating.
  for (let i = 0; i < w * h * 0.02; i++) {
    ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '90,100,115'},${Math.random() * 0.25})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(40,50,65,0.75)';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('SCRATCH TO REVEAL', w / 2, h / 2 + 34);
  ctx.font = '64px system-ui, sans-serif';
  ctx.fillText('🍺', w / 2, h / 2 - 24);
}

function paintImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = img.naturalWidth * scale;
  const sh = img.naturalHeight * scale;
  ctx.drawImage(img, (w - sw) / 2, (h - sh) / 2, sw, sh);

  // Subtle bottom pill so it's clear the photo is scratchable.
  const pillW = Math.min(w - 32, 210);
  const pillH = 34;
  const px = (w - pillW) / 2;
  const py = h - pillH - 18;
  ctx.fillStyle = 'rgba(15, 27, 45, 0.78)';
  ctx.beginPath();
  ctx.roundRect(px, py, pillW, pillH, 999);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff8e6';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('SCRATCH TO REVEAL', w / 2, py + pillH / 2 + 0.5);
  ctx.restore();
}

export function ScratchCard({
  day,
  number,
  name,
  revealed,
  onReveal,
  hasPhoto,
  onViewPhoto,
  onRate,
  ratingCount = 0,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const initiallyRevealed = useRef(revealed);
  const [cleared, setCleared] = useState(revealed);
  const [celebrate, setCelebrate] = useState(false);

  const drawing = useRef(false);
  const scratched = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const lastCheck = useRef(0);
  const finished = useRef(revealed);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || initiallyRevealed.current) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    paintCover(ctx, rect.width, rect.height);

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled || scratched.current || finished.current) return;
      paintImageCover(ctx, img, rect.width, rect.height);
    };
    img.src = `${import.meta.env.BASE_URL}beers/${String(number).padStart(2, '0')}.jpg`;

    return () => {
      cancelled = true;
    };
  }, [number]);

  function point(e: ReactPointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * (e.currentTarget.width / (window.devicePixelRatio || 1)),
      y: ((e.clientY - rect.top) / rect.height) * (e.currentTarget.height / (window.devicePixelRatio || 1)),
    };
  }

  function scratch(e: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = e.currentTarget;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const p = point(e);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = BRUSH_RADIUS * 2;
    ctx.beginPath();
    if (last.current) {
      ctx.moveTo(last.current.x, last.current.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    } else {
      ctx.arc(p.x, p.y, BRUSH_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    }
    last.current = p;
  }

  function scratchedFraction(canvas: HTMLCanvasElement): number {
    const ctx = canvas.getContext('2d');
    if (!ctx) return 0;
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    // Sample sparsely; exact precision isn't needed.
    const stride = 4 * 11;
    let clear = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += stride) {
      total++;
      if (data[i] < 128) clear++;
    }
    return total ? clear / total : 0;
  }

  function checkProgress(canvas: HTMLCanvasElement, force = false) {
    if (finished.current) return;
    const now = performance.now();
    if (!force && now - lastCheck.current < 150) return;
    lastCheck.current = now;
    if (scratchedFraction(canvas) >= REVEAL_THRESHOLD) {
      finished.current = true;
      setCleared(true);
      setCelebrate(true);
      onReveal();
    }
  }

  function onPointerDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (finished.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    scratched.current = true;
    last.current = null;
    scratch(e);
  }

  function onPointerMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || finished.current) return;
    scratch(e);
    checkProgress(e.currentTarget);
  }

  function endStroke(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    checkProgress(e.currentTarget, true);
  }

  return (
    <div className="scratch-wrap">
      <div className="scratch-card">
        <div className="scratch-prize">
          <span className="prize-day">Day {day}</span>
          <span className="prize-label">Today's beer is from</span>
          <span className="prize-name">{name}</span>
          <span className="prize-number">Beer #{number}</span>
        </div>

        {!initiallyRevealed.current && (
          <canvas
            ref={canvasRef}
            className={`scratch-canvas${cleared ? ' scratch-canvas--gone' : ''}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endStroke}
            onPointerCancel={endStroke}
            aria-label={`Scratch card for day ${day}`}
          />
        )}
        {celebrate && <Confetti />}
      </div>
      {cleared && (hasPhoto || onRate) && (
        <div className="reveal-actions">
          {hasPhoto && onViewPhoto && (
            <button type="button" className="view-photo-btn" onClick={onViewPhoto}>
              🍺 View beer photo
            </button>
          )}
          {onRate && (
            <button type="button" className="view-photo-btn" onClick={onRate}>
              ★ Rate &amp; comment{ratingCount > 0 ? ` (${ratingCount})` : ''}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
