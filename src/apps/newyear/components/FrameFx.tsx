import React, { useMemo } from 'react';
import type { FrameId } from '../lib/wishStyle';

type Loop = 'stripes' | 'glint' | 'dots' | 'aurora';
type Corner = 'sway' | 'twinkle' | 'spin' | 'bell';
type Particles = 'snow' | 'sugar' | 'dust' | 'petals';

interface FxConfig {
  /** Border thickness in px (must match lib/wishStyle.ts). */
  bw: number;
  /** Colour of the light that runs around the border once, and of the glow. */
  glow: string;
  loop: Loop;
  /** Colour of the glint that circles the border. */
  glint?: string;
  corner: Corner;
  particles?: Particles;
  /** Soft diagonal shine that sweeps across the card. */
  sheen?: boolean;
  /** Little red berries twinkling on the border. */
  berries?: boolean;
  /** The card's glow breathes. */
  pulse?: boolean;
}

/** Which animation each frame gets while its wish is on the big screen. (`none` has none.) */
export const FRAME_FX: Partial<Record<FrameId, FxConfig>> = {
  ema: { bw: 10, glow: '#ffd9a0', loop: 'glint', glint: '#fff3d0', corner: 'sway', sheen: true },
  mizuhiki: { bw: 10, glow: '#ff8a7a', loop: 'stripes', corner: 'sway' },
  kikko: { bw: 8, glow: '#ffd24a', loop: 'glint', glint: '#fff3b0', corner: 'twinkle', sheen: true, pulse: true },
  asanoha: { bw: 8, glow: '#ff6b6b', loop: 'dots', corner: 'twinkle', pulse: true },
  sakura: { bw: 6, glow: '#ffb7cf', loop: 'glint', glint: '#ffffff', corner: 'sway', particles: 'petals', pulse: true },
  gold: { bw: 8, glow: '#ffd24a', loop: 'glint', glint: '#fff3b0', corner: 'twinkle', particles: 'dust', sheen: true, pulse: true },
  shimenawa: { bw: 10, glow: '#ffe9a8', loop: 'glint', glint: '#ffffff', corner: 'sway', sheen: true },
  seigaiha: { bw: 8, glow: '#9ad0ff', loop: 'glint', glint: '#e8f6ff', corner: 'spin', pulse: true },
  sunrise: { bw: 7, glow: '#ffb347', loop: 'aurora', corner: 'twinkle', particles: 'dust', pulse: true },
  ume: { bw: 6, glow: '#ff7aa2', loop: 'glint', glint: '#ffe0ea', corner: 'twinkle', particles: 'petals' },
};

export const hasFrameFx = (frame: FrameId) => frame in FRAME_FX;

const SUGAR = ['#ff6b6b', '#ffd24a', '#6ee7a0', '#6cc6ff', '#ff9ad5', '#ffffff'];
const BERRIES = [
  { x: 14, side: 'top' },
  { x: 40, side: 'bottom' },
  { x: 66, side: 'top' },
  { x: 88, side: 'bottom' },
  { y: 35, side: 'left' },
  { y: 68, side: 'right' },
] as const;

/** Rises with the card: border light, glow, particles. Purely decorative (pointer-events: none). */
export function FrameFx({ frame, radius, delay }: { frame: FrameId; radius: number; delay: number }) {
  const cfg = FRAME_FX[frame];
  const bits = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        x: ((i * 37 + 11) % 97) + 1,
        y: ((i * 53 + 7) % 89) + 4,
        s: 3 + ((i * 5) % 4),
        d: ((i * 13) % 17) / 6,
        t: 2.4 + ((i * 7) % 9) / 4,
        dx: (((i * 29) % 21) - 10) * 2,
        c: SUGAR[i % SUGAR.length],
      })),
    [],
  );
  if (!cfg) return null;

  const vars = {
    '--bw': `${cfg.bw}px`,
    '--rr': `${radius}px`,
    '--fx-delay': `${delay}s`,
    '--fx-glow': cfg.glow,
    '--fx-glint': cfg.glint ?? '#ffffff',
  } as React.CSSProperties;

  return (
    <div className="fx-root" style={vars} aria-hidden="true">
      {/* inside the card: falling snow / sugar, drifting gold dust, a shine sweeping across */}
      {(cfg.particles || cfg.sheen) && (
        <div className="fx-clip" style={{ borderRadius: Math.max(0, radius - cfg.bw) }}>
          {cfg.sheen && <div className="fx-sheen" />}
          {cfg.particles === 'snow' &&
            bits.map((b, i) => (
              <span
                key={i}
                className="fx-fall"
                style={{ left: `${b.x}%`, width: b.s, height: b.s, background: '#fff', animationDelay: `calc(var(--fx-delay) + ${b.d}s)`, animationDuration: `${b.t + 1.5}s`, ['--dx' as string]: `${b.dx}px` }}
              />
            ))}
          {cfg.particles === 'petals' &&
            bits.map((b, i) => (
              <span
                key={i}
                className="fx-fall"
                style={{ left: `${b.x}%`, width: b.s + 3, height: b.s + 1, borderRadius: '70% 30% 70% 30%', background: i % 2 ? '#ffb7cf' : '#ff8fb3', animationDelay: `calc(var(--fx-delay) + ${b.d}s)`, animationDuration: `${b.t + 2.5}s`, ['--dx' as string]: `${b.dx}px`, rotate: `${i * 47}deg` }}
              />
            ))}
          {cfg.particles === 'sugar' &&
            bits.map((b, i) => (
              <span
                key={i}
                className="fx-fall"
                style={{ left: `${b.x}%`, width: b.s + 2, height: 3, borderRadius: 2, background: b.c, animationDelay: `calc(var(--fx-delay) + ${b.d}s)`, animationDuration: `${b.t + 2}s`, ['--dx' as string]: `${b.dx}px`, rotate: `${i * 40}deg` }}
              />
            ))}
          {cfg.particles === 'dust' &&
            bits.map((b, i) => (
              <span
                key={i}
                className="fx-dust"
                style={{ left: `${b.x}%`, top: `${b.y}%`, width: b.s + 1, height: b.s + 1, animationDelay: `calc(var(--fx-delay) + ${b.d}s)`, animationDuration: `${b.t}s` }}
              />
            ))}
        </div>
      )}

      {/* on the border: a light runs around once, then the frame's own loop */}
      <div className="fx-ringbox">
        <div className="fx-draw" />
        <div className={`fx-loop fx-loop-${cfg.loop}`} />
        {cfg.berries &&
          BERRIES.map((b, i) => (
            <span
              key={i}
              className="fx-berry"
              style={{
                ...(b.side === 'top' ? { top: cfg.bw / 2 - 3, left: `${b.x}%` } : {}),
                ...(b.side === 'bottom' ? { bottom: cfg.bw / 2 - 3, left: `${b.x}%` } : {}),
                ...(b.side === 'left' ? { left: cfg.bw / 2 - 3, top: `${b.y}%` } : {}),
                ...(b.side === 'right' ? { right: cfg.bw / 2 - 3, top: `${b.y}%` } : {}),
                animationDelay: `calc(var(--fx-delay) + ${i * 0.35}s)`,
              }}
            />
          ))}
      </div>
    </div>
  );
}
