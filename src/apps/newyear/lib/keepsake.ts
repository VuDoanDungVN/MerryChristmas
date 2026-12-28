import { stickerSrc } from './christmasIcons';
import { FORTUNES, FRAMES, FRAME_KEEPSAKE, type FrameId } from './wishStyle';
import type { FortuneId, WishKind } from '../types/christmas';

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const ch of Array.from(text)) {
    if (ch === '\n') {
      lines.push(cur);
      cur = '';
      continue;
    }
    if (ctx.measureText(cur + ch).width > maxW && cur) {
      lines.push(cur);
      cur = ch;
    } else cur += ch;
  }
  if (cur) lines.push(cur);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const BRUSH = '"Yuji Boku", "Klee One", "Hiragino Mincho ProN", serif';

/** A shareable 1080x1350 年賀状 (nengajō): the guest's sticker, their kanji of the year, their message card and the fortune drawn. */
export async function makeKeepsake(opts: {
  shapeId: string;
  preview: string | null;
  name: string;
  message: string;
  frame: FrameId;
  title: string;
  kind?: WishKind;
  toName?: string;
  kanji?: string;
  fortune?: FortuneId;
}): Promise<Blob | null> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  try {
    await Promise.all([document.fonts.load(`120px ${BRUSH}`, '賀正一字'), document.fonts.load('600 40px "Klee One"', 'あ')]);
  } catch {
    // fall back to the system fonts
  }

  // vermilion paper with a golden rising sun and soft waves
  const bg = ctx.createRadialGradient(W / 2, H * 0.25, 80, W / 2, H * 0.4, H * 0.9);
  bg.addColorStop(0, '#d9403a');
  bg.addColorStop(0.6, '#a3231f');
  bg.addColorStop(1, '#6e1519');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const sun = ctx.createRadialGradient(W / 2, 330, 40, W / 2, 330, 520);
  sun.addColorStop(0, 'rgba(255,224,138,0.55)');
  sun.addColorStop(0.45, 'rgba(255,190,90,0.18)');
  sun.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, 900);
  ctx.save();
  ctx.strokeStyle = 'rgba(245,194,107,0.22)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 7; row++) {
    for (let col = -1; col < 9; col++) {
      const x = col * 150 + (row % 2) * 75;
      const y = H - 40 - row * 40;
      for (let k = 1; k <= 3; k++) {
        ctx.beginPath();
        ctx.arc(x, y, k * 24, Math.PI, 0);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  // a few sakura petals
  for (let i = 0; i < 40; i++) {
    ctx.save();
    ctx.translate(Math.random() * W, Math.random() * H);
    ctx.rotate(Math.random() * Math.PI);
    ctx.globalAlpha = 0.35 + Math.random() * 0.45;
    ctx.fillStyle = i % 2 ? '#ffc2d6' : '#ff9fbd';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10 + Math.random() * 8, 6 + Math.random() * 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe08a';
  ctx.shadowColor = 'rgba(60,10,10,0.5)';
  ctx.shadowBlur = 12;
  ctx.font = `130px ${BRUSH}`;
  ctx.fillText('賀正', W / 2, 150);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.font = '600 40px "Klee One", sans-serif';
  ctx.fillText('2027  あけましておめでとうございます', W / 2, 215);

  // sticker (and the kanji of the year beside it)
  const img = await loadImg(opts.preview ?? stickerSrc(opts.shapeId));
  const hasKanji = Boolean(opts.kanji);
  const box = hasKanji ? 400 : 480;
  const cx = hasKanji ? 330 : W / 2;
  const cy = 250 + box / 2;
  const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, box * 0.75);
  glow.addColorStop(0, 'rgba(255,236,170,0.65)');
  glow.addColorStop(0.5, 'rgba(255,236,170,0.22)');
  glow.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - box, cy - box, box * 2, box * 2);
  if (img) {
    const k = Math.min(box / img.naturalWidth, box / img.naturalHeight);
    ctx.drawImage(img, cx - (img.naturalWidth * k) / 2, cy - (img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
  }
  if (hasKanji && opts.kanji) {
    const kx = 790;
    ctx.save();
    ctx.fillStyle = '#fff6e0';
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(kx, cy, 190, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#d4a017';
    ctx.stroke();
    ctx.fillStyle = '#2a1008';
    ctx.font = `300px ${BRUSH}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.kanji, kx, cy + 14);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#d7263d';
    ctx.font = '600 34px "Klee One", sans-serif';
    ctx.fillText('今年の一字', kx, cy + 150);
    ctx.restore();
  }

  // message card
  const cardW = 880;
  ctx.font = '600 50px "Klee One", "Hiragino Maru Gothic ProN", "Yu Gothic", sans-serif';
  const lines = wrap(ctx, opts.message, cardW - 110).slice(0, 6);
  const lineH = 68;
  const cardH = Math.max(170, lines.length * lineH + 90);
  const cardX = (W - cardW) / 2;
  const cardY = 800;
  const radius = 40;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '600 38px "Klee One", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(opts.name, cardX + cardW - 20, cardY - 18);
  if (opts.toName && opts.kind && opts.kind !== 'wish') {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe08a';
    ctx.fillText(`${opts.toName} さんへ${opts.kind === 'otoshidama' ? ' 🧧' : ''}`, cardX + 20, cardY - 18);
  }
  ctx.textAlign = 'center';

  const extra = FRAME_KEEPSAKE[opts.frame];
  roundRect(ctx, cardX, cardY, cardW, cardH, radius);
  ctx.fillStyle = extra?.fill ?? '#4a141b';
  ctx.fill();
  if (extra) {
    ctx.save();
    ctx.lineWidth = extra.width;
    ctx.strokeStyle = extra.stroke;
    ctx.lineCap = 'round';
    if (extra.dash) ctx.setLineDash(extra.dash);
    if (extra.glow) {
      ctx.shadowColor = extra.glow;
      ctx.shadowBlur = 24;
    }
    roundRect(ctx, cardX, cardY, cardW, cardH, radius);
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#f3d9a4';
    roundRect(ctx, cardX, cardY, cardW, cardH, radius);
    ctx.stroke();
  }
  const corner = FRAMES.find((f) => f.id === opts.frame)?.corner;
  if (corner) {
    ctx.font = '60px sans-serif';
    ctx.fillText(corner, cardX + 4, cardY + 30);
    ctx.fillText(corner, cardX + cardW - 4, cardY + 30);
    ctx.fillText(corner, cardX + 4, cardY + cardH + 30);
    ctx.fillText(corner, cardX + cardW - 4, cardY + cardH + 30);
  }

  ctx.fillStyle = extra?.text ?? '#fff';
  ctx.font = '600 50px "Klee One", "Hiragino Maru Gothic ProN", "Yu Gothic", sans-serif';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, cardY + 45 + lineH * (i + 0.75)));

  // omikuji result as a red seal
  if (opts.fortune) {
    const f = FORTUNES[opts.fortune];
    const sx = cardX + cardW - 80;
    const sy = cardY + cardH + 95;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#d7263d';
    roundRect(ctx, -90, -50, 180, 100, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffe08a';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.font = `64px ${BRUSH}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(f.label, 0, 4);
    ctx.restore();
    ctx.fillStyle = '#ffe9c4';
    ctx.textAlign = 'left';
    ctx.font = '600 32px "Klee One", sans-serif';
    ctx.fillText(`おみくじ: ${f.label}`, cardX + 10, sy + 12);
    ctx.textAlign = 'center';
  }

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '600 34px "Klee One", sans-serif';
  ctx.fillText(opts.title, W / 2, H - 50);

  return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/png'));
}
