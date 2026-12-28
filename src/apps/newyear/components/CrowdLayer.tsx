import React, { useEffect, useRef } from 'react';
import { stickerSrc, BUILT_IN_CHRISTMAS_SHAPES } from '../lib/christmasIcons';
import type { CustomIcon, Wish } from '../types/christmas';

function hash(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
const frac = (h: number, k: number) => (Math.imul(h ^ (h >>> k), 2654435761) >>> 0) / 4294967296;

const BUILT_IN = new Set(BUILT_IN_CHRISTMAS_SHAPES.map((s) => s.id));

/**
 * The wishes beyond the newest few hundred. Hundreds of live, bouncing DOM stickers is what a screen can animate, so
 * the older wishes are painted once on a single canvas behind them (a tiling of small icons that gets finer the more
 * wishes there are) instead of being dropped. Positions come from each wish's id, so every screen shows the same wall.
 */
export function CrowdLayer({
  wishes,
  customIcons,
  width,
  height,
  dim,
}: {
  wishes: Wish[];
  customIcons: CustomIcon[];
  width: number;
  height: number;
  dim?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const images = useRef(new Map<string, HTMLImageElement | 'pending' | 'none'>());
  const raf = useRef(0);
  const latest = useRef({ wishes, customIcons, width, height });
  latest.current = { wishes, customIcons, width, height };

  const srcFor = (shapeId: string): string | null => {
    if (BUILT_IN.has(shapeId)) return stickerSrc(shapeId);
    const c = latest.current.customIcons.find((i) => i.id === shapeId);
    return c && c.kind === 'image' && c.imageUrl ? c.imageUrl : null;
  };

  const draw = () => {
    const canvas = ref.current;
    if (!canvas) return;
    const { wishes: list, width: W, height: H } = latest.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const m = list.length;
    if (m === 0 || W <= 0 || H <= 0) return;

    // A grid with one cell per wish; which wish gets which cell is decided by the id hash (a stable shuffle).
    const cell0 = Math.max(4, Math.sqrt((W * H) / m));
    const cols = Math.max(1, Math.floor(W / cell0));
    const rows = Math.ceil(m / cols);
    const cw = W / cols;
    const ch = H / rows;
    const order = list
      .map((w) => ({ w, h: hash(w.id) }))
      .sort((a, b) => a.h - b.h || a.w.id.localeCompare(b.w.id));

    ctx.globalAlpha = 0.62;
    let pending = false;
    for (let i = 0; i < order.length; i++) {
      const { w, h } = order[i];
      const cx = (i % cols) * cw + cw / 2 + (frac(h, 5) - 0.5) * cw * 0.35;
      const cy = Math.floor(i / cols) * ch + ch / 2 + (frac(h, 11) - 0.5) * ch * 0.35;
      const size = Math.min(cw, ch) * 1.25;
      const src = srcFor(w.shapeId);
      let img = src ? images.current.get(src) : 'none';
      if (src && !img) {
        const el = new Image();
        el.onload = () => {
          images.current.set(src, el);
          schedule();
        };
        el.onerror = () => images.current.set(src, 'none');
        el.src = src;
        images.current.set(src, 'pending');
        img = 'pending';
      }
      if (img === 'pending') {
        pending = true;
        continue;
      }
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((frac(h, 17) - 0.5) * 0.7);
      if (img && img !== 'none') {
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
      } else {
        ctx.fillStyle = w.accentColor;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    void pending;
  };

  const schedule = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(draw);
  };

  const sig = `${wishes.length}:${wishes[0]?.id ?? ''}:${wishes[wishes.length - 1]?.id ?? ''}:${customIcons.length}:${width}x${height}`;
  useEffect(() => {
    schedule();
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  if (wishes.length === 0) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="absolute left-0 top-0 pointer-events-none"
      style={{ width, height, opacity: dim ? 0.15 : 1, transition: 'opacity 500ms' }}
    />
  );
}
