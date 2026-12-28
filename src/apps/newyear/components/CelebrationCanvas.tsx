import { useEffect, useRef } from 'react';

export type CelebrationEffect = 'fireworks' | 'snow' | 'both';

interface Rocket {
  x: number;
  y: number;
  vy: number;
  targetY: number;
  hue: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  hue: number;
  size: number;
}

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  phase: number;
  sprite: number; // -1 = soft dot
  opacity: number;
  born: number;
}

const FLAKE_SRC = ['petal-a', 'petal-b', 'petal-c', 'petal-d'].map((n) => `/stage/${n}.svg`);
/** New-year palette: golds, vermilion, a touch of pink. */
const FIREWORK_HUES = [42, 46, 38, 355, 12, 330, 48];

/**
 * Fireworks and / or thrown snow, drawn on a transparent canvas that fills its parent.
 * Mount it for as long as the celebration should last; it cleans up on unmount.
 */
export function CelebrationCanvas({ effect }: { effect: CelebrationEffect }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = parent.clientWidth;
    let h = parent.clientHeight;
    const resize = () => {
      w = parent.clientWidth;
      h = parent.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(parent);

    const sprites = FLAKE_SRC.map((src) => {
      const img = new Image();
      img.src = src;
      return img;
    });

    const useFireworks = effect === 'fireworks' || effect === 'both';
    const useSnow = effect === 'snow' || effect === 'both';
    const unit = () => Math.min(w, h) / 700;

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const flakes: Flake[] = [];
    const rand = Math.random;

    const explode = (x: number, y: number, hue: number) => {
      const count = 54;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rand() * 0.2;
        const sp = (2.2 + rand() * 4.2) * unit() * 1.4;
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0,
          max: 55 + rand() * 40,
          hue: hue + (rand() - 0.5) * 30,
          size: 2.6 + rand() * 2.4,
        });
      }
    };

    const launch = () => {
      rockets.push({
        x: w * (0.1 + rand() * 0.8),
        y: h,
        vy: -(h / 48) * (0.85 + rand() * 0.3),
        targetY: h * (0.12 + rand() * 0.38),
        hue: FIREWORK_HUES[Math.floor(rand() * FIREWORK_HUES.length)],
      });
    };

    const throwSnow = (n: number, fromCentre: boolean) => {
      for (let i = 0; i < n; i++) {
        const big = rand() < 0.38;
        let x: number;
        let y: number;
        let vx: number;
        let vy: number;
        if (fromCentre) {
          const a = rand() * Math.PI * 2;
          const sp = (1.5 + rand() * 8) * unit() * 1.3;
          x = w / 2;
          y = h * 0.5;
          vx = Math.cos(a) * sp;
          vy = Math.sin(a) * sp - 2 * unit();
        } else {
          x = rand() * w;
          y = -20;
          vx = (rand() - 0.5) * 1.2;
          vy = (0.8 + rand() * 1.6) * unit() * 1.3;
        }
        flakes.push({
          x,
          y,
          vx,
          vy,
          size: (big ? 22 + rand() * 30 : 3 + rand() * 5) * Math.max(0.6, unit() * 1.1),
          rot: rand() * 360,
          vr: (rand() - 0.5) * 4,
          phase: rand() * Math.PI * 2,
          sprite: big ? Math.floor(rand() * sprites.length) : -1,
          opacity: 0.75 + rand() * 0.25,
          born: 0,
        });
      }
    };

    if (useFireworks) {
      launch();
      explode(w * 0.5, h * 0.3, FIREWORK_HUES[0]);
    }
    if (useSnow) throwSnow(110, true);

    const start = performance.now();
    let last = start;
    let nextRocket = 260;
    let nextSnow = 0;
    let raf = 0;

    const frame = (now: number) => {
      const t = now - start;
      const dt = Math.min(3, (now - last) / 16.667);
      last = now;

      if (useFireworks && t < 3600 && t >= nextRocket) {
        launch();
        if (rand() < 0.45) launch();
        nextRocket = t + 330 + rand() * 280;
      }
      if (useSnow && t < 4200 && t >= nextSnow) {
        throwSnow(5, false);
        nextSnow = t + 150;
      }

      ctx.clearRect(0, 0, w, h);

      // Rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy * dt;
        r.vy *= 0.985;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `hsla(${r.hue}, 100%, 75%, 0.9)`;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
        if (r.y <= r.targetY || Math.abs(r.vy) < 1.4) {
          explode(r.x, r.y, r.hue);
          rockets.splice(i, 1);
        }
      }

      // Sparks
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.max) {
          sparks.splice(i, 1);
          continue;
        }
        s.vx *= 0.975;
        s.vy = s.vy * 0.975 + 0.05 * unit() * 1.5 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const k = 1 - s.life / s.max;
        ctx.strokeStyle = `hsla(${s.hue}, 100%, ${60 + 20 * k}%, ${k})`;
        ctx.lineWidth = s.size * (0.45 + k * 0.55);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x - s.vx * 2.2, s.y - s.vy * 2.2);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
        ctx.fillStyle = `hsla(${s.hue}, 100%, 85%, ${Math.min(1, k * 1.4)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Snow
      ctx.globalCompositeOperation = 'source-over';
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.born += dt;
        f.vx *= 0.965;
        f.vy = f.vy * 0.975 + (0.035 + f.size * 0.0006) * dt * Math.max(0.7, unit());
        f.x += (f.vx + Math.sin(f.born * 0.05 + f.phase) * 0.45) * dt;
        f.y += f.vy * dt;
        f.rot += f.vr * dt;
        if (f.y > h + 60 || f.x < -60 || f.x > w + 60) {
          flakes.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = f.opacity;
        const img = f.sprite >= 0 ? sprites[f.sprite] : null;
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate((f.rot * Math.PI) / 180);
          ctx.drawImage(img, -f.size / 2, -f.size / 2, f.size, f.size);
          ctx.restore();
        } else {
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.size);
          g.addColorStop(0, 'rgba(255,236,170,1)');
          g.addColorStop(0.5, 'rgba(255,214,140,0.7)');
          g.addColorStop(1, 'rgba(255,214,140,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [effect]);

  return <canvas ref={ref} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />;
}
