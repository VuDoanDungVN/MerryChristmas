import { useEffect, useRef } from 'react';

const COLORS = ['#ff4d4f', '#ffd24a', '#4cd964', '#4fc3f7', '#ffffff', '#ff8ad8'];

/** One-shot confetti shower over the whole screen (two bursts from the top corners, then falling paper). */
export function Confetti({ duration = 4500 }: { duration?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    type P = { x: number; y: number; vx: number; vy: number; r: number; vr: number; s: number; c: string; born: number };
    const ps: P[] = [];
    const spawn = (x: number, dir: number, n: number, born: number) => {
      for (let i = 0; i < n; i++) {
        const a = (Math.random() * 0.8 + 0.15) * Math.PI * 0.5;
        const sp = 7 + Math.random() * 9;
        ps.push({
          x,
          y: h * 0.15,
          vx: Math.cos(a) * sp * dir,
          vy: -Math.sin(a) * sp * 0.4 + Math.random() * 2,
          r: Math.random() * 6,
          vr: (Math.random() - 0.5) * 0.4,
          s: 6 + Math.random() * 7,
          c: COLORS[Math.floor(Math.random() * COLORS.length)],
          born,
        });
      }
    };
    const start = performance.now();
    spawn(0, 1, 70, 0);
    spawn(w, -1, 70, 0);
    let rain = 0;
    let raf = 0;
    const frame = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, w, h);
      if (t < duration * 0.6 && ++rain % 6 === 0) {
        for (let i = 0; i < 6; i++) {
          ps.push({
            x: Math.random() * w,
            y: -10,
            vx: (Math.random() - 0.5) * 2,
            vy: 2 + Math.random() * 3,
            r: Math.random() * 6,
            vr: (Math.random() - 0.5) * 0.3,
            s: 6 + Math.random() * 6,
            c: COLORS[Math.floor(Math.random() * COLORS.length)],
            born: t,
          });
        }
      }
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.vx *= 0.985;
        p.vy = Math.min(p.vy + 0.18, 5.5);
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        if (p.y > h + 20) {
          ps.splice(i, 1);
          continue;
        }
        const fade = Math.max(0, Math.min(1, (duration - t) / 900));
        ctx.globalAlpha = fade;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.scale(1, Math.cos(p.r * 2.3));
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      }
      if (t < duration && ps.length) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [duration]);
  return <canvas ref={ref} className="fixed inset-0 z-50 pointer-events-none" style={{ width: '100%', height: '100%' }} />;
}
