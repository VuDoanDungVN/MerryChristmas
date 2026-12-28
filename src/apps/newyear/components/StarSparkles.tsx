import React from 'react';

// Positions as fractions of the icon box; some sit just outside it so the stars frame the icon.
const STARS = [
  { x: -0.06, y: 0.12, s: 0.13, d: 0 },
  { x: 0.98, y: 0.04, s: 0.16, d: 0.35 },
  { x: 1.04, y: 0.5, s: 0.1, d: 0.8 },
  { x: 0.9, y: 0.92, s: 0.14, d: 1.15 },
  { x: -0.04, y: 0.72, s: 0.11, d: 0.55 },
  { x: 0.42, y: -0.08, s: 0.1, d: 1.4 },
  { x: 0.22, y: 0.98, s: 0.09, d: 0.2 },
  { x: 0.7, y: 0.22, s: 0.08, d: 1.0 },
];

/** Twinkling ✦ stars around an icon (same look as the stars that flash when the ranking opens). */
export function StarSparkles({ size, delay = 0 }: { size: number; delay?: number }) {
  return (
    <div className="absolute inset-0 z-10 pointer-events-none" aria-hidden="true">
      {STARS.map((st, i) => (
        <span
          key={i}
          className="absolute rp-spark leading-none"
          style={{
            left: `${st.x * 100}%`,
            top: `${st.y * 100}%`,
            fontSize: Math.max(12, size * st.s),
            animationDelay: `${delay + st.d}s`,
            animationDuration: `${1.8 + (i % 3) * 0.4}s`,
            color: i % 3 === 2 ? '#ffffff' : '#ffe27a',
          }}
        >
          ✦
        </span>
      ))}
    </div>
  );
}
