import { useEffect, useMemo, useState } from 'react';

const COLORS = ['#f5b83d', '#fff8e6', '#e8553d', '#4fc3a1', '#6aa7ff', '#ff8fb1'];

interface Piece {
  x: number;
  y: number;
  rot: number;
  size: number;
  color: string;
  delay: number;
}

/** One-shot confetti burst from the center of its container. */
export function Confetti({ count = 48 }: { count?: number }) {
  const [visible, setVisible] = useState(true);

  const pieces = useMemo<Piece[]>(
    () =>
      Array.from({ length: count }, () => {
        const angle = Math.random() * Math.PI * 2;
        const dist = 90 + Math.random() * 170;
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - 60,
          rot: Math.random() * 720 - 360,
          size: 6 + Math.random() * 6,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          delay: Math.random() * 0.12,
        };
      }),
    [count],
  );

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 2200);
    return () => clearTimeout(t);
  }, []);

  if (!visible) return null;

  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            width: p.size,
            height: p.size * 0.5,
            background: p.color,
            animationDelay: `${p.delay}s`,
            ['--x' as string]: `${p.x}px`,
            ['--y' as string]: `${p.y}px`,
            ['--r' as string]: `${p.rot}deg`,
          }}
        />
      ))}
    </div>
  );
}
