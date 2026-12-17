// Ten Christmas costumes for the selfie mode. Every costume is drawn on a 400x400 canvas with an
// oval hole for the guest's face: `back` is painted before the face (body, wings, antlers...) and
// `front` after it (hats, beards, scarves, bows...).

export const FACE = { cx: 200, cy: 185, rx: 68, ry: 84 };

export interface Costume {
  id: string;
  label: string;
  back: string;
  front: string;
}

const star = (cx: number, cy: number, r: number, fill: string) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    return `${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`;
  }).join(' ');
  return `<polygon points="${pts}" fill="${fill}" stroke="#e0a526" stroke-width="3" stroke-linejoin="round"/>`;
};

export const COSTUMES: Costume[] = [
  // Default: just the face, no costume.
  { id: 'none', label: '衣装なし', back: '', front: '' },
  {
    id: 'santa',
    label: 'サンタクロース',
    back: `<path d="M60 400C60 318 125 268 200 268s140 50 140 132z" fill="#d42a2a"/><rect x="184" y="284" width="32" height="116" fill="#fff"/><rect x="60" y="372" width="280" height="28" fill="#222" opacity=".85"/><rect x="176" y="368" width="48" height="32" rx="4" fill="#f5c13a"/>`,
    front: `<path d="M120 112Q130 30 215 28Q262 30 304 68Q270 58 262 82Q272 100 280 112Z" fill="#d42a2a"/><rect x="108" y="94" width="184" height="34" rx="17" fill="#fff"/><circle cx="304" cy="68" r="18" fill="#fff"/><path d="M130 222C130 276 166 326 200 330C234 326 270 276 270 222C252 240 228 246 200 246C172 246 148 240 130 222Z" fill="#fff" stroke="#e6e6ee" stroke-width="3"/>`,
  },
  {
    id: 'reindeer',
    label: 'トナカイ',
    back: `<g stroke="#7a4a21" stroke-width="13" stroke-linecap="round" fill="none"><path d="M142 116L108 48M125 82L88 72M114 62L110 28"/><path d="M258 116L292 48M275 82L312 72M286 62L290 28"/></g><path d="M64 400C64 320 128 270 200 270s136 50 136 130z" fill="#b97a47"/>`,
    front: `<ellipse cx="120" cy="130" rx="22" ry="36" transform="rotate(-32 120 130)" fill="#b97a47"/><ellipse cx="280" cy="130" rx="22" ry="36" transform="rotate(32 280 130)" fill="#b97a47"/><circle cx="200" cy="207" r="18" fill="#e02525"/><circle cx="194" cy="200" r="5" fill="#fff" opacity=".6"/><path d="M118 264Q200 304 282 264L290 296Q200 336 110 296Z" fill="#d42a2a"/><path d="M146 276l8 36M186 284l6 38M232 284l-4 38" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  },
  {
    id: 'snowman',
    label: '雪だるま',
    back: `<circle cx="200" cy="334" r="100" fill="#f4f8fc" stroke="#cfdce8" stroke-width="4"/><circle cx="200" cy="338" r="9" fill="#333"/><circle cx="200" cy="372" r="9" fill="#333"/><ellipse cx="200" cy="185" rx="94" ry="108" fill="#f4f8fc" stroke="#cfdce8" stroke-width="4"/>`,
    front: `<rect x="108" y="86" width="184" height="20" rx="8" fill="#222"/><rect x="140" y="22" width="120" height="70" rx="8" fill="#222"/><rect x="140" y="64" width="120" height="16" fill="#d42a2a"/><path d="M200 198L256 208L200 220Z" fill="#f08a24"/><path d="M108 266Q200 306 292 266L298 298Q200 340 102 298Z" fill="#2f8f4e"/><path d="M150 282l6 38M200 290l0 40" stroke="#d42a2a" stroke-width="9" stroke-linecap="round"/>`,
  },
  {
    id: 'elf',
    label: 'エルフ',
    back: `<path d="M60 400C60 320 125 270 200 270s140 50 140 130z" fill="#2f9e4f"/><path d="M104 272L132 304L160 276L186 308L214 308L240 276L268 304L296 272Q200 326 104 272Z" fill="#d42a2a"/>`,
    front: `<path d="M136 168L82 124L138 216Z" fill="#f3c9a5" stroke="#d9a67f" stroke-width="3" stroke-linejoin="round"/><path d="M264 168L318 124L262 216Z" fill="#f3c9a5" stroke="#d9a67f" stroke-width="3" stroke-linejoin="round"/><path d="M114 114Q146 52 224 12Q250 70 286 114Z" fill="#2f9e4f"/><rect x="108" y="96" width="184" height="26" rx="13" fill="#d42a2a"/><circle cx="224" cy="14" r="14" fill="#f5c13a"/>`,
  },
  {
    id: 'mrs-claus',
    label: 'サンタさんの奥さん',
    back: `<circle cx="124" cy="192" r="50" fill="#e6e6ee"/><circle cx="276" cy="192" r="50" fill="#e6e6ee"/><circle cx="200" cy="92" r="46" fill="#e6e6ee"/><path d="M60 400C60 320 125 270 200 270s140 50 140 130z" fill="#c92a3a"/><path d="M150 272Q200 334 250 272L262 400L138 400Z" fill="#fff"/>`,
    front: `<path d="M124 110Q138 44 200 38Q264 44 278 110Z" fill="#c92a3a"/><rect x="112" y="94" width="176" height="30" rx="15" fill="#fff"/><circle cx="200" cy="36" r="15" fill="#fff"/><g fill="none" stroke="#5a3b2e" stroke-width="6"><circle cx="172" cy="172" r="22"/><circle cx="228" cy="172" r="22"/><path d="M194 172h12"/></g>`,
  },
  {
    id: 'gingerbread',
    label: 'ジンジャーブレッド',
    back: `<circle cx="200" cy="185" r="114" fill="#c98a4b"/><circle cx="200" cy="185" r="106" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="2 14" stroke-linecap="round"/><ellipse cx="200" cy="350" rx="92" ry="80" fill="#c98a4b"/><ellipse cx="82" cy="322" rx="46" ry="24" transform="rotate(-32 82 322)" fill="#c98a4b"/><ellipse cx="318" cy="322" rx="46" ry="24" transform="rotate(32 318 322)" fill="#c98a4b"/><circle cx="200" cy="318" r="11" fill="#d42a2a"/><circle cx="200" cy="352" r="11" fill="#2f9e4f"/><circle cx="200" cy="386" r="10" fill="#3a7bd5"/>`,
    front: `<ellipse cx="200" cy="185" rx="68" ry="84" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="2 14" stroke-linecap="round"/>`,
  },
  {
    id: 'angel',
    label: 'クリスマスの天使',
    back: `<path d="M152 292C58 272 16 192 38 118C82 150 104 192 144 232Z" fill="#fff" stroke="#dfe3ee" stroke-width="4"/><path d="M248 292C342 272 384 192 362 118C318 150 296 192 256 232Z" fill="#fff" stroke="#dfe3ee" stroke-width="4"/><path d="M80 400C80 322 135 272 200 272s120 50 120 128z" fill="#fff" stroke="#dfe3ee" stroke-width="4"/><path d="M150 300Q200 340 250 300" fill="none" stroke="#f5c13a" stroke-width="8" stroke-linecap="round"/>`,
    front: `<ellipse cx="200" cy="78" rx="60" ry="15" fill="none" stroke="#f5c13a" stroke-width="11"/><circle cx="130" cy="92" r="6" fill="#f5c13a"/>`,
  },
  {
    id: 'tree',
    label: 'クリスマスツリー',
    back: `<polygon points="200,26 56,206 344,206" fill="#3b9a58"/><polygon points="200,100 40,304 360,304" fill="#2f8f4e"/><polygon points="200,180 20,400 380,400" fill="#27794a"/>`,
    front: `${star(200, 30, 26, '#f5c13a')}<path d="M72 298Q200 344 332 290" stroke="#f5c13a" stroke-width="6" fill="none" stroke-dasharray="2 12" stroke-linecap="round"/><circle cx="104" cy="268" r="13" fill="#d42a2a"/><circle cx="302" cy="256" r="13" fill="#f5c13a"/><circle cx="78" cy="358" r="14" fill="#3a7bd5"/><circle cx="326" cy="350" r="14" fill="#d42a2a"/><circle cx="150" cy="340" r="12" fill="#f5c13a"/><circle cx="252" cy="366" r="13" fill="#3a7bd5"/><circle cx="130" cy="214" r="9" fill="#f5c13a"/><circle cx="274" cy="214" r="9" fill="#d42a2a"/>`,
  },
  {
    id: 'penguin',
    label: 'ペンギン',
    back: `<ellipse cx="200" cy="340" rx="106" ry="86" fill="#2b2f3a"/><ellipse cx="200" cy="362" rx="62" ry="62" fill="#fff"/><ellipse cx="94" cy="332" rx="22" ry="54" transform="rotate(25 94 332)" fill="#2b2f3a"/><ellipse cx="306" cy="332" rx="22" ry="54" transform="rotate(-25 306 332)" fill="#2b2f3a"/><ellipse cx="160" cy="394" rx="34" ry="12" fill="#f08a24"/><ellipse cx="240" cy="394" rx="34" ry="12" fill="#f08a24"/><circle cx="200" cy="185" r="110" fill="#2b2f3a"/>`,
    front: `<path d="M118 110Q120 46 200 40Q280 46 282 110Z" fill="#d42a2a"/><rect x="110" y="98" width="180" height="28" rx="13" fill="#fff"/><circle cx="200" cy="38" r="16" fill="#fff"/><path d="M116 268Q200 304 284 268L290 296Q200 332 110 296Z" fill="#3a7bd5"/>`,
  },
  {
    id: 'gift',
    label: 'プレゼントボックス',
    back: `<rect x="92" y="286" width="216" height="114" rx="6" fill="#d42a2a"/><rect x="188" y="286" width="24" height="114" fill="#f5c13a"/>`,
    front: `<rect x="78" y="262" width="244" height="36" rx="8" fill="#b81f1f"/><rect x="188" y="262" width="24" height="36" fill="#f5c13a"/><path d="M200 98C150 28 98 58 128 98C150 114 180 106 200 98Z" fill="#f5c13a" stroke="#e0a526" stroke-width="3"/><path d="M200 98C250 28 302 58 272 98C250 114 220 106 200 98Z" fill="#f5c13a" stroke="#e0a526" stroke-width="3"/><circle cx="200" cy="98" r="15" fill="#e0a526"/>`,
  },
];

const svgUrl = (inner: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="800" height="800">${inner}</svg>`,
  )}`;

const imageCache = new Map<string, Promise<HTMLImageElement>>();
function loadSvg(inner: string): Promise<HTMLImageElement> {
  let p = imageCache.get(inner);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('costume image failed'));
      img.src = svgUrl(inner);
    });
    imageCache.set(inner, p);
  }
  return p;
}

/** Face photo size: the oval's bounding box, so it drops straight into the costume's face hole. */
export const FACE_PX = { w: 272, h: Math.round((272 * FACE.ry) / FACE.rx) };

/**
 * Cuts the guest's face out of a camera frame (or photo) with the on-screen oval guide.
 * `boxW` x `boxH` is the preview box the source is shown in with object-fit: cover; the oval is
 * centred horizontally at `ovalCy` (fraction of the height) with half-width `ovalRx` (fraction of the width).
 * Everything outside the oval is transparent.
 */
export function cropFace(
  source: HTMLVideoElement | HTMLImageElement,
  boxW: number,
  boxH: number,
  oval: { cy: number; rx: number },
  mirror: boolean,
): HTMLCanvasElement | null {
  const sw = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const sh = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!sw || !sh) return null;
  const s = Math.max(boxW / sw, boxH / sh);
  const ox = (boxW - sw * s) / 2;
  const oy = (boxH - sh * s) / 2;
  const rx = boxW * oval.rx;
  const ry = (rx * FACE.ry) / FACE.rx;
  const cx = boxW / 2;
  const cy = boxH * oval.cy;
  const sx = (cx - rx - ox) / s;
  const sy = (cy - ry - oy) / s;
  const sW = (2 * rx) / s;
  const sH = (2 * ry) / s;

  const c = document.createElement('canvas');
  c.width = FACE_PX.w;
  c.height = FACE_PX.h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.beginPath();
  ctx.ellipse(c.width / 2, c.height / 2, c.width / 2, c.height / 2, 0, 0, Math.PI * 2);
  ctx.clip();
  if (mirror) {
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, sW, sH, 0, 0, c.width, c.height);
  return c;
}

/** Face + costume flattened into one transparent image. */
export async function composeSelfie(face: HTMLCanvasElement, costume: Costume, px = 384): Promise<string> {
  if (costume.id === 'none') {
    const c = document.createElement('canvas');
    c.width = px;
    c.height = px;
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('canvas unavailable');
    const h = px * 0.94;
    const w = (h * face.width) / face.height;
    const x = (px - w) / 2;
    const y = (px - h) / 2;
    ctx.drawImage(face, x, y, w, h);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = px * 0.014;
    ctx.beginPath();
    ctx.ellipse(px / 2, px / 2, w / 2 - ctx.lineWidth / 2, h / 2 - ctx.lineWidth / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    let out = c.toDataURL('image/webp', 0.88);
    if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/png');
    return out;
  }
  const [back, front] = await Promise.all([loadSvg(costume.back), loadSvg(costume.front)]);
  const c = document.createElement('canvas');
  c.width = px;
  c.height = px;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  const k = px / 400;
  ctx.drawImage(back, 0, 0, px, px);
  ctx.drawImage(face, (FACE.cx - FACE.rx) * k, (FACE.cy - FACE.ry) * k, FACE.rx * 2 * k, FACE.ry * 2 * k);
  ctx.drawImage(front, 0, 0, px, px);
  let data = c.toDataURL('image/webp', 0.88);
  if (!data.startsWith('data:image/webp')) data = c.toDataURL('image/png');
  return data;
}
