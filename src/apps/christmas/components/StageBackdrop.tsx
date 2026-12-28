import React, { useMemo } from 'react';
import type { SnowIntensity } from '../types/christmas';

const FLAKES = ['flake-a', 'flake-b', 'flake-c', 'flake-d'];
const FLAKE_COUNT: Record<SnowIntensity, number> = { off: 0, gentle: 10, festive: 18, blizzard: 30 };

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tiles an image horizontally, mirroring every other tile so edges always line up. */
export function MirrorStrip({
  src,
  height,
  ratio,
  width,
  className,
  style,
}: {
  src: string;
  height: number;
  ratio: number;
  width: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const tileW = height * ratio;
  const count = Math.max(1, Math.ceil(width / tileW) + 1);
  return (
    <div
      className={`absolute left-0 right-0 flex justify-center overflow-hidden pointer-events-none select-none ${className ?? ''}`}
      style={{ height, ...style }}
      aria-hidden="true"
    >
      <div className="flex shrink-0" style={{ width: tileW * count }}>
        {Array.from({ length: count }, (_, i) => (
          <img
            key={i}
            src={src}
            alt=""
            draggable={false}
            className="block shrink-0"
            style={{
              width: tileW,
              height,
              transform: i % 2 === 1 ? 'scaleX(-1)' : undefined,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function Snowflakes({
  intensity,
  width,
  extra = 0,
  light = false,
}: {
  intensity: SnowIntensity;
  width: number;
  extra?: number;
  /** On a light page the white flakes get a soft blue-grey halo so they stay visible. */
  light?: boolean;
}) {
  const flakes = useMemo(() => {
    const rand = rng(77);
    return Array.from({ length: FLAKE_COUNT[intensity] + (intensity === 'off' ? 0 : extra) }, (_, i) => ({
      id: i,
      src: FLAKES[Math.floor(rand() * FLAKES.length)],
      left: rand() * 100,
      size: 22 + rand() * 54,
      dur: 16 + rand() * 20,
      delay: -rand() * 36,
      sway: (rand() - 0.5) * 120,
      spin: (rand() - 0.5) * 360,
      opacity: 0.55 + rand() * 0.45,
    }));
  }, [intensity, extra]);

  const scale = width < 600 ? 0.65 : 1;
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {flakes.map((f) => (
        <img
          key={f.id}
          src={`/stage/${f.src}.png`}
          alt=""
          draggable={false}
          className="absolute top-0"
          style={
            {
              left: `${f.left}%`,
              width: f.size * scale,
              opacity: f.opacity,
              '--sway': `${f.sway}px`,
              '--spin': `${f.spin}deg`,
              animation: `stage-fall ${f.dur}s linear ${f.delay}s infinite`,
              filter: light ? 'drop-shadow(0 0 3px rgba(90,120,160,0.85)) brightness(0.95)' : undefined,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
