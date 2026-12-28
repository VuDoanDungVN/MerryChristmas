import React, { useMemo } from 'react';
import { rng } from './StageBackdrop';

/**
 * Top garland: a twisted rope with 提灯 (lanterns), 紙垂 (paper streamers) and bells hanging from it.
 * Everything sways in a light breeze; the lantern's tassel lags behind the body and each strand flutters on its own.
 * `scale` sizes the lanterns, `speed` the sway (0 = still).
 */
type Kind = 'lantern' | 'shide' | 'bell';

function Tassel() {
  const strands = [-6, -2, 2, 6];
  return (
    <g style={{ transformOrigin: '40px 99px', animation: 'ny-tassel var(--dur) ease-in-out var(--tdelay) infinite' }}>
      <line x1="40" y1="99" x2="40" y2="120" stroke="#e0b04a" strokeWidth="3" />
      {strands.map((dx, i) => (
        <g
          key={i}
          style={{
            transformOrigin: '40px 116px',
            animation: `ny-strand calc(var(--dur) * ${0.55 + i * 0.07}) ease-in-out calc(var(--tdelay) - ${i * 0.17}s) infinite`,
          }}
        >
          <line x1={40 + dx * 0.7} y1="116" x2={40 + dx * 1.6} y2="144" stroke="#e0b04a" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="40" cy="116" r="5" fill="#d7263d" stroke="#8a1020" strokeWidth="1.5" />
    </g>
  );
}

function Shide() {
  return (
    <svg viewBox="0 0 32 92" width="100%" height="100%" style={{ overflow: 'visible', display: 'block' }}>
      <line x1="16" y1="0" x2="16" y2="10" stroke="#c7a35a" strokeWidth="3" />
      <path
        d="M2 10 L30 10 L30 32 L20 32 L20 54 L30 54 L30 76 L16 76 L16 90 L2 90 L2 76 L12 76 L12 54 L2 54 L2 32 L12 32 Z"
        fill="#fff"
        stroke="#d8c8a0"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Bell() {
  return (
    <svg viewBox="0 0 24 44" width="100%" height="100%" style={{ overflow: 'visible', display: 'block' }}>
      <line x1="12" y1="0" x2="12" y2="21" stroke="#c7a35a" strokeWidth="2" />
      <circle cx="12" cy="30" r="9" fill="#f5c26b" stroke="#a87b1a" strokeWidth="2" />
      <rect x="9" y="26" width="6" height="8" fill="#b81c2c" />
    </svg>
  );
}

export function LanternRow({
  height,
  width,
  scale = 1,
  speed = 1,
  className,
}: {
  /** Height of the whole garland band (px). */
  height: number;
  width: number;
  scale?: number;
  /** Sway speed multiplier, 0 = still. */
  speed?: number;
  className?: string;
}) {
  const sc = height / 175;
  const step = 108 * sc;
  const count = Math.ceil(width / step) + 1;
  const still = speed <= 0.001;

  const items = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: count }, (_, i) => {
      const kind: Kind = i % 4 === 0 ? 'lantern' : i % 4 === 2 ? 'shide' : 'bell';
      return {
        i,
        kind,
        x: (i + 0.5) * step,
        dur: 4.6 + r() * 2.2,
        delay: r() * 6,
        amp: 2.4 + r() * 1.6,
        tamp: 5 + r() * 3,
      };
    });
  }, [count, step]);

  const baseDims: Record<Kind, [number, number]> = {
    lantern: [80 * 0.9, 150 * 0.9],
    shide: [32 * 0.78, 92 * 0.78],
    bell: [24 * 0.9, 44 * 0.9],
  };

  return (
    <div className={`absolute left-0 right-0 top-0 pointer-events-none select-none ${className ?? ''}`} style={{ height }} aria-hidden="true">
      <div
        className="absolute left-0 right-0 top-0"
        style={{
          height: 40 * sc,
          backgroundImage: 'url(/stage/rope.svg)',
          backgroundRepeat: 'repeat-x',
          backgroundSize: `${26 * sc}px ${40 * sc}px`,
        }}
      />
      {items.map((it) => {
        const k = it.kind === 'lantern' ? scale : Math.max(0.8, Math.min(1.3, 0.8 + scale * 0.2));
        const [bw, bh] = baseDims[it.kind];
        const w = bw * sc * k;
        const h = bh * sc * k;
        const dur = (it.dur / Math.max(0.05, speed)).toFixed(2);
        const style = {
          left: it.x - w / 2,
          top: 26 * sc,
          width: w,
          height: h,
          transformOrigin: '50% 0',
          willChange: still ? undefined : 'transform',
          '--amp': `${it.kind === 'lantern' ? it.amp : it.amp * 1.3}deg`,
          '--tamp': `${it.tamp}deg`,
          '--dur': `${dur}s`,
          '--tdelay': `${(-(it.delay + 8) + it.dur * 0.16).toFixed(2)}s`,
          animation: still ? undefined : `ny-sway ${dur}s ease-in-out ${-it.delay}s infinite`,
        } as React.CSSProperties;
        return (
          <div key={it.i} className="absolute" style={style}>
            {it.kind === 'lantern' ? <LanternWithTassel still={still} /> : it.kind === 'shide' ? <Shide /> : <Bell />}
          </div>
        );
      })}
    </div>
  );
}

function LanternWithTassel({ still }: { still: boolean }) {
  return (
    <svg viewBox="0 0 80 150" width="100%" height="100%" style={{ overflow: 'visible', display: 'block' }}>
      <defs>
        <linearGradient id="ny-lg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff5a4a" />
          <stop offset="1" stopColor="#b81c2c" />
        </linearGradient>
      </defs>
      <g style={still ? { animation: 'none' } : undefined}>
        <line x1="40" y1="0" x2="40" y2="16" stroke="#5a3a12" strokeWidth="3" />
        <rect x="24" y="14" width="32" height="9" rx="3" fill="#2a1a0a" />
        <ellipse cx="40" cy="56" rx="36" ry="38" fill="url(#ny-lg)" stroke="#7a1020" strokeWidth="3" />
        {[-0.5, -0.25, 0, 0.25, 0.5].map((k) => (
          <path key={k} d={`M${40 + k * 40} 20 Q${40 + k * 72} 56 ${40 + k * 40} 92`} fill="none" stroke="#7a1020" strokeWidth="1.6" opacity=".55" />
        ))}
        <rect x="24" y="90" width="32" height="9" rx="3" fill="#2a1a0a" />
        <circle cx="40" cy="56" r="14" fill="#fff3c4" opacity=".92" />
        <path d="M34 50 L46 50 M40 46 L40 66 M33 60 L47 60" stroke="#b81c2c" strokeWidth="3" strokeLinecap="round" />
      </g>
      {still ? (
        <g>
          <line x1="40" y1="99" x2="40" y2="120" stroke="#e0b04a" strokeWidth="3" />
          {[-6, -2, 2, 6].map((dx) => (
            <line key={dx} x1={40 + dx * 0.7} y1="116" x2={40 + dx * 1.6} y2="144" stroke="#e0b04a" strokeWidth="2.2" strokeLinecap="round" />
          ))}
          <circle cx="40" cy="116" r="5" fill="#d7263d" stroke="#8a1020" strokeWidth="1.5" />
        </g>
      ) : (
        <Tassel />
      )}
    </svg>
  );
}
