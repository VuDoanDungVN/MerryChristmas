import { useEffect, useState } from 'react';
import type { SnowIntensity } from '../types/christmas';

interface SnowfallCanvasProps {
  intensity: SnowIntensity;
  rgbColor: string;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  swayOffset: number;
}

const INTENSITY_COUNTS: Record<SnowIntensity, number> = {
  off: 0,
  gentle: 55,
  festive: 110,
  blizzard: 190,
};

export function SnowfallCanvas({ intensity, rgbColor }: SnowfallCanvasProps) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const canvas = document.getElementById('noel-snow-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (intensity === 'off' || reducedMotion) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const count = INTENSITY_COUNTS[intensity];
    const speedMult = intensity === 'blizzard' ? 1.55 : intensity === 'festive' ? 1.15 : 0.85;

    const flakes: Snowflake[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1.1 + Math.random() * 2.8,
      speedY: (0.45 + Math.random() * 1.15) * speedMult,
      speedX: (Math.random() - 0.5) * 0.45,
      opacity: 0.22 + Math.random() * 0.58,
      swayOffset: Math.random() * Math.PI * 2,
    }));

    let tick = 0;
    const render = () => {
      tick += 0.012;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(tick + f.swayOffset) * 0.32;

        if (f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
        }
        if (f.x > width + 8) f.x = -8;
        if (f.x < -8) f.x = width + 8;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgbColor}, ${f.opacity})`;
        ctx.fill();
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [intensity, rgbColor, reducedMotion]);

  if (intensity === 'off' || reducedMotion) return null;

  return (
    <canvas
      id="noel-snow-canvas"
      className="fixed inset-0 pointer-events-none z-10"
      aria-hidden="true"
    />
  );
}
