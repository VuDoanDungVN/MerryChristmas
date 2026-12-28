import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import type { WishKind } from '../types/christmas';

/** Seconds before the ema / envelope has finished its entrance and the wish card may appear. */
export const GIFT_REVEAL_S = 1.4;

const GOLD = ['#ffd54a', '#ffe9a8', '#f5c26b', '#ffffff', '#ffb347'];
const PINK = ['#ffc2d6', '#ff9fbd', '#ffe0ea'];

/**
 * The entrance of a new wish: an ema (wooden votive plaque) swings down from the top on its rope, or — for an
 * お年玉 — a red envelope pops in, shakes and opens. At the end gold sparks and sakura petals burst out.
 * Everything is positioned around its own centre.
 */
export function GiftBurst({ size, kind = 'wish' }: { size: number; kind?: WishKind }) {
  const S = size;
  const D = GIFT_REVEAL_S;
  const pieces = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => {
        const a = (i / 44) * Math.PI * 2 + ((i * 37) % 11) * 0.05;
        const dist = S * (0.5 + (((i * 53) % 17) / 17) * 0.95);
        return {
          dx: Math.cos(a) * dist,
          dy: Math.sin(a) * dist * 0.9 - S * 0.2,
          rot: ((i * 71) % 720) - 360,
          color: i % 3 === 0 ? PINK[i % PINK.length] : GOLD[i % GOLD.length],
          w: S * (0.03 + ((i * 7) % 5) * 0.011),
          h: S * (0.045 + ((i * 11) % 4) * 0.02),
          petal: i % 3 === 0,
          dur: 0.9 + ((i * 13) % 7) * 0.08,
        };
      }),
    [S],
  );

  const plaqueW = S * 0.62;
  const plaqueH = S * 0.5;

  return (
    <div className="absolute pointer-events-none" style={{ width: S, height: S, left: '50%', top: 0, marginLeft: -S / 2 }}>
      {/* warm glow: flickers like lantern light, then flares at the reveal */}
      <motion.div
        className="absolute rounded-full"
        style={{ left: '50%', top: '50%', width: S * 1.3, height: S * 1.3, marginLeft: -S * 0.65, marginTop: -S * 0.65, background: 'radial-gradient(circle closest-side, rgba(255,226,140,0.7), rgba(255,226,140,0.22) 55%, rgba(255,226,140,0) 100%)' }}
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: [0, 0.8, 0.55, 0.9, 0], scale: [0.4, 0.9, 0.85, 1.1, 1.5] }}
        transition={{ duration: D + 0.45, times: [0, 0.3, 0.6, 0.85, 1], ease: 'easeOut' }}
      />

      {kind === 'otoshidama' ? (
        <motion.div
          className="absolute"
          style={{ left: '50%', top: '50%', width: S * 0.46, height: S * 0.66, marginLeft: -S * 0.23, marginTop: -S * 0.33 }}
          initial={{ scale: 0.15, opacity: 0, rotate: -20 }}
          animate={{
            scale: [0.15, 1.12, 1, 1, 1, 1.08, 1.3],
            opacity: [0, 1, 1, 1, 1, 1, 0],
            rotate: [-20, 6, 0, -6, 6, 0, 0],
          }}
          transition={{ duration: D + 0.25, times: [0, 0.3, 0.42, 0.52, 0.62, 0.86, 1], ease: 'easeOut' }}
        >
          <svg viewBox="0 0 120 170" width="100%" height="100%">
            <rect x="6" y="8" width="108" height="156" rx="10" fill="#d7263d" stroke="#8a1020" strokeWidth="4" />
            <rect x="14" y="16" width="92" height="140" rx="6" fill="none" stroke="#f5c26b" strokeWidth="2.5" />
            <circle cx="60" cy="96" r="22" fill="#fff3c4" stroke="#d4a017" strokeWidth="3" />
            <path d="M60 80 L60 112 M48 90 L72 90 M50 102 L70 102" stroke="#d7263d" strokeWidth="4" strokeLinecap="round" />
            <path d="M6 8 L60 66 L114 8 Z" fill="#e8394d" stroke="#8a1020" strokeWidth="4" strokeLinejoin="round" />
            <path d="M52 62 L60 74 L68 62" fill="#f5c26b" stroke="#a87b1a" strokeWidth="2.5" strokeLinejoin="round" />
          </svg>
        </motion.div>
      ) : (
        <motion.div
          className="absolute"
          style={{ left: '50%', top: 0, width: plaqueW, height: S * 0.95, marginLeft: -plaqueW / 2, transformOrigin: '50% 0%' }}
          initial={{ y: -S * 0.9, rotate: -22, opacity: 0 }}
          animate={{
            y: [-S * 0.9, 0, -S * 0.06, 0, 0],
            rotate: [-22, 12, -7, 3, 0],
            opacity: [0, 1, 1, 1, 0],
            scale: [1, 1, 1, 1, 1.25],
          }}
          transition={{ duration: D + 0.25, times: [0, 0.4, 0.62, 0.82, 1], ease: 'easeOut' }}
        >
          <svg viewBox="0 0 120 150" width="100%" height="100%">
            <path d="M60 0 L60 40" stroke="#c7a35a" strokeWidth="4" />
            <path d="M60 36 L60 42" stroke="#d7263d" strokeWidth="6" strokeLinecap="round" />
            <path d="M10 70 L60 40 L110 70 L110 140 L10 140 Z" fill="#d9a96b" stroke="#7a4a22" strokeWidth="5" strokeLinejoin="round" />
            <path d="M20 76 L60 52 L100 76 L100 132 L20 132 Z" fill="#f2d3a0" stroke="#b9824a" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="60" cy="38" r="7" fill="none" stroke="#7a4a22" strokeWidth="3.5" />
            <path d="M42 100 L78 100 M42 114 L70 114" stroke="#8a5a2a" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
            <path d="M88 84 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z" fill="#f5c26b" />
          </svg>
        </motion.div>
      )}

      {/* the burst at the reveal: gold sparks and sakura petals */}
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{
            left: '50%',
            top: '46%',
            width: p.w,
            height: p.petal ? p.w * 1.4 : p.h,
            marginLeft: -p.w / 2,
            background: p.color,
            borderRadius: p.petal ? '70% 30% 70% 30%' : 2,
            boxShadow: p.petal ? undefined : `0 0 ${S * 0.02}px ${p.color}`,
          }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.3, rotate: 0 }}
          animate={{ x: p.dx, y: [0, p.dy, p.dy + S * 0.25], opacity: [0, 1, 1, 0], scale: [0.3, 1, 0.9], rotate: p.rot }}
          transition={{ delay: D - 0.15, duration: p.dur + 0.5, ease: 'easeOut', opacity: { times: [0, 0.1, 0.7, 1] } }}
        />
      ))}
    </div>
  );
}
