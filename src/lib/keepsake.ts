import { stickerSrc } from './christmasIcons';
import { FRAMES, FRAME_KEEPSAKE, type FrameId } from './wishStyle';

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

/** A shareable 1080x1350 picture: the guest's sticker, their message card (with frame), and the event title. */
export async function makeKeepsake(opts: {
  shapeId: string;
  preview: string | null;
  name: string;
  message: string;
  frame: FrameId;
  title: string;
}): Promise<Blob | null> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createRadialGradient(W / 2, H * 0.3, 80, W / 2, H * 0.4, H * 0.85);
  bg.addColorStop(0, '#4a6e3e');
  bg.addColorStop(0.6, '#406036');
  bg.addColorStop(1, '#2f4a28');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // soft snow dots
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.25 + Math.random() * 0.5;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(Math.random() * W, Math.random() * H, 2 + Math.random() * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'italic 700 92px "Great Vibes", "Klee One", Georgia, serif';
  ctx.fillText('Merry Christmas', W / 2, 130);

  // sticker with a warm glow
  const img = await loadImg(opts.preview ?? stickerSrc(opts.shapeId));
  const box = 520;
  const cy = 190 + box / 2;
  const glow = ctx.createRadialGradient(W / 2, cy, 20, W / 2, cy, box * 0.75);
  glow.addColorStop(0, 'rgba(255,236,170,0.65)');
  glow.addColorStop(0.5, 'rgba(255,236,170,0.22)');
  glow.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, cy - box, W, box * 2);
  if (img) {
    const s = Math.min(box / img.naturalWidth, box / img.naturalHeight);
    ctx.drawImage(img, (W - img.naturalWidth * s) / 2, cy - (img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
  }

  // message card
  ctx.font = '600 50px "Klee One", "Hiragino Maru Gothic ProN", "Yu Gothic", sans-serif';
  const cardW = 880;
  const lines = wrap(ctx, opts.message, cardW - 110).slice(0, 7);
  const lineH = 70;
  const cardH = Math.max(170, lines.length * lineH + 90);
  const cardX = (W - cardW) / 2;
  const cardY = 760;
  const radius = 44;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '600 38px "Klee One", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(opts.name, cardX + cardW - 20, cardY - 18);
  ctx.textAlign = 'center';

  roundRect(ctx, cardX, cardY, cardW, cardH, radius);
  const extra = FRAME_KEEPSAKE[opts.frame];
  ctx.fillStyle = extra?.fill ?? (opts.frame === 'snow' ? '#27536b' : '#26421f');
  ctx.fill();
  if (opts.frame === 'candy') {
    ctx.save();
    roundRect(ctx, cardX, cardY, cardW, cardH, radius);
    ctx.lineWidth = 22;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.setLineDash([26, 26]);
    ctx.strokeStyle = '#e5493b';
    ctx.stroke();
    ctx.restore();
  } else if (opts.frame === 'snow') {
    ctx.save();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#cfeeff';
    ctx.setLineDash([24, 16]);
    roundRect(ctx, cardX, cardY, cardW, cardH, radius);
    ctx.stroke();
    ctx.restore();
  } else if (opts.frame === 'star') {
    ctx.save();
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#ffd24a';
    ctx.shadowColor = 'rgba(255,210,74,0.8)';
    ctx.shadowBlur = 24;
    roundRect(ctx, cardX, cardY, cardW, cardH, radius);
    ctx.stroke();
    ctx.restore();
  } else if (extra) {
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
    ctx.strokeStyle = '#fff';
    roundRect(ctx, cardX, cardY, cardW, cardH, radius);
    ctx.stroke();
  }
  const corner = FRAMES.find((f) => f.id === opts.frame)?.corner;
  if (corner) {
    ctx.font = '64px sans-serif';
    ctx.fillText(corner, cardX + 4, cardY + 30);
    ctx.fillText(corner, cardX + cardW - 4, cardY + 30);
    ctx.fillText(corner, cardX + 4, cardY + cardH + 30);
    ctx.fillText(corner, cardX + cardW - 4, cardY + cardH + 30);
  }

  ctx.fillStyle = '#fff';
  ctx.font = '600 50px "Klee One", "Hiragino Maru Gothic ProN", "Yu Gothic", sans-serif';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, cardY + 45 + lineH * (i + 0.75)));

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 36px "Klee One", sans-serif';
  ctx.fillText(opts.title, W / 2, H - 70);

  return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/png'));
}
