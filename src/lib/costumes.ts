// Costumes for the selfie mode. Everything is drawn on a 400x400 canvas.
//  - 'svg' costumes are drawn here: `back` is painted before the face (body, wings, antlers...) and
//    `front` after it (hats, beards, scarves, bows...). The face fits the oval FACE.
//  - 'sticker' costumes reuse the photo-style stickers in /public/stickers: either the face goes on
//    top of the sticker ("over", replacing the cartoon face) or behind it ("under", e.g. under a hat).

export const FACE = { cx: 200, cy: 185, rx: 68, ry: 84 };
const FACE_RATIO = FACE.ry / FACE.rx;

interface BaseCostume {
  id: string;
  label: string;
}

export interface SvgCostume extends BaseCostume {
  kind: 'svg';
  back: string;
  front: string;
}

export interface StickerCostume extends BaseCostume {
  kind: 'sticker';
  src: string;
  layer: 'over' | 'under';
  /** Face oval centre and half-width in the 400x400 canvas (height follows the face ratio). */
  face: { cx: number; cy: number; rx: number };
  /** Where the sticker is drawn (default: centred, filling the canvas). */
  art?: { x: number; y: number; w: number };
}

export interface NoCostume extends BaseCostume {
  kind: 'none';
}

export type Costume = SvgCostume | StickerCostume | NoCostume;

// ---------- shared drawing helpers ----------
const INK = '#4a2f2a';
const O = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const O3 = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
const lg = (id: string, c1: string, c2: string) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
const defs = (...items: string[]) => `<defs>${items.join('')}</defs>`;
const RING = `<ellipse cx="200" cy="185" rx="68" ry="84" fill="none" stroke="#fff" stroke-width="6"/>`;
const sparkle = (x: number, y: number, r: number, fill = '#fff') =>
  `<path d="M${x} ${y - r}Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y}Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r}Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y}Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z" fill="${fill}"/>`;
const star = (cx: number, cy: number, r: number) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.5;
    return `${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`;
  }).join(' ');
  return `<polygon points="${pts}" fill="url(#gold)" ${O3}/>`;
};
const GOLD = lg('gold', '#ffe27a', '#f0a921');
const SHINE = (d: string, op = 0.28) => `<path d="${d}" fill="#fff" opacity="${op}"/>`;

export const COSTUMES: Costume[] = [
  { kind: 'none', id: 'none', label: '衣装なし' },

  // ---------------------------------------------------------------- Santa
  {
    kind: 'svg',
    id: 'santa',
    label: 'サンタクロース',
    back:
      defs(lg('red', '#f0524f', '#c0242b')) +
      `<path d="M50 400C50 310 120 260 200 260s150 50 150 140z" fill="url(#red)" ${O}/>` +
      SHINE('M92 392C92 332 132 298 176 288C140 312 118 346 116 392Z', 0.22) +
      `<path d="M104 290Q200 340 296 290" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round"/>` +
      `<rect x="184" y="314" width="32" height="56" rx="16" fill="#fff" ${O3}/>` +
      `<rect x="50" y="368" width="300" height="32" fill="#3a2a2e"/>` +
      `<rect x="168" y="362" width="64" height="40" rx="8" fill="#f5c13a" ${O3}/><rect x="184" y="374" width="32" height="16" rx="4" fill="#3a2a2e"/>`,
    front:
      RING +
      defs(lg('hat', '#f0524f', '#c0242b')) +
      `<path d="M112 120C106 54 150 16 208 18C246 19 276 40 298 78C272 70 256 78 252 94C264 104 280 114 290 122Z" fill="url(#hat)" ${O}/>` +
      SHINE('M136 100C138 62 166 38 198 34C168 54 154 76 154 100Z', 0.3) +
      `<rect x="96" y="96" width="208" height="42" rx="21" fill="#fff" ${O}/>` +
      `<circle cx="298" cy="80" r="21" fill="#fff" ${O}/>` +
      `<path d="M122 218C122 282 160 336 200 342C240 336 278 282 278 218C256 240 230 248 200 248C170 248 144 240 122 218Z" fill="#fff" stroke="#c9cfe0" stroke-width="5" stroke-linejoin="round"/>` +
      `<ellipse cx="172" cy="250" rx="34" ry="18" fill="#fff" stroke="#c9cfe0" stroke-width="4"/><ellipse cx="228" cy="250" rx="34" ry="18" fill="#fff" stroke="#c9cfe0" stroke-width="4"/>` +
      `<ellipse cx="172" cy="248" rx="28" ry="12" fill="#fff"/><ellipse cx="228" cy="248" rx="28" ry="12" fill="#fff"/>`,
  },

  // ------------------------------------------------------------- Reindeer
  {
    kind: 'svg',
    id: 'reindeer',
    label: 'トナカイ',
    back:
      defs(lg('fur', '#c98a54', '#a86a3a')) +
      ['M146 112L112 46M128 80L90 70M116 60L112 26', 'M254 112L288 46M272 80L310 70M284 60L288 26']
        .map(
          (d) =>
            `<path d="${d}" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#b8763f" stroke-width="12" stroke-linecap="round"/>`,
        )
        .join('') +
      `<path d="M56 400C56 318 124 266 200 266s144 52 144 134z" fill="url(#fur)" ${O}/>` +
      SHINE('M92 392C92 336 128 300 172 290C138 316 120 350 118 392Z', 0.2),
    front:
      RING +
      defs(lg('fur2', '#c98a54', '#a86a3a')) +
      `<ellipse cx="118" cy="132" rx="23" ry="38" transform="rotate(-32 118 132)" fill="url(#fur2)" ${O}/><ellipse cx="118" cy="134" rx="11" ry="22" transform="rotate(-32 118 134)" fill="#f2b9a4"/>` +
      `<ellipse cx="282" cy="132" rx="23" ry="38" transform="rotate(32 282 132)" fill="url(#fur2)" ${O}/><ellipse cx="282" cy="134" rx="11" ry="22" transform="rotate(32 282 134)" fill="#f2b9a4"/>` +
      `<circle cx="200" cy="208" r="19" fill="#e5252a" ${O3}/><circle cx="193" cy="201" r="6" fill="#fff" opacity=".7"/>` +
      `<path d="M114 262Q200 306 286 262L294 296Q200 342 106 296Z" fill="#d42a2a" ${O}/>` +
      `<path d="M146 280l8 40M190 290l4 44M238 288l-6 42" stroke="#fff" stroke-width="9" stroke-linecap="round"/>` +
      `<circle cx="200" cy="330" r="13" fill="#ffd24a" ${O3}/><path d="M200 340v10" stroke="${INK}" stroke-width="3.5"/>` +
      sparkle(84, 96, 12) +
      sparkle(318, 112, 9),
  },

  // -------------------------------------------------------------- Snowman
  {
    kind: 'svg',
    id: 'snowman',
    label: '雪だるま',
    back:
      defs(lg('snow', '#ffffff', '#d6e6f4')) +
      `<g fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"><path d="M110 330L40 290M70 306L52 270"/><path d="M290 330L360 290M330 306L348 270"/></g>` +
      `<circle cx="200" cy="336" r="102" fill="url(#snow)" ${O}/>` +
      `<circle cx="200" cy="344" r="10" fill="${INK}"/><circle cx="200" cy="378" r="10" fill="${INK}"/>` +
      `<ellipse cx="200" cy="185" rx="96" ry="110" fill="url(#snow)" ${O}/>` +
      SHINE('M126 120C140 82 176 70 200 72C170 90 150 118 146 150Z', 0.5),
    front:
      RING +
      defs(lg('top', '#4b4b58', '#1f1f27')) +
      `<rect x="102" y="84" width="196" height="24" rx="12" fill="#2b2b35" ${O}/>` +
      `<rect x="136" y="18" width="128" height="76" rx="14" fill="url(#top)" ${O}/>` +
      `<rect x="136" y="62" width="128" height="20" fill="#d42a2a" ${O3}/>` +
      `<circle cx="256" cy="80" r="9" fill="#2f9e4f" ${O3}/><circle cx="270" cy="86" r="8" fill="#e5252a" ${O3}/>` +
      `<path d="M198 198L260 210L198 224Z" fill="#f59a2c" ${O3}/>` +
      `<circle cx="136" cy="200" r="11" fill="#ff9aa8" opacity=".55"/><circle cx="264" cy="200" r="11" fill="#ff9aa8" opacity=".55"/>` +
      `<path d="M104 262Q200 306 296 262L304 298Q200 346 96 298Z" fill="#2f9e4f" ${O}/>` +
      `<path d="M140 282l6 44M200 292l0 50M258 284l-6 42" stroke="#d42a2a" stroke-width="10" stroke-linecap="round"/>` +
      sparkle(80, 120, 12) +
      sparkle(330, 150, 10),
  },

  // ------------------------------------------------------------------ Elf
  {
    kind: 'svg',
    id: 'elf',
    label: 'エルフ',
    back:
      defs(lg('grn', '#47c26a', '#238a45')) +
      `<path d="M50 400C50 316 120 264 200 264s150 52 150 136z" fill="url(#grn)" ${O}/>` +
      SHINE('M92 392C92 336 130 300 174 290C140 316 120 350 118 392Z', 0.2) +
      `<path d="M100 270L128 308L156 276L184 312L216 312L244 276L272 308L300 270Q200 328 100 270Z" fill="#e0383e" ${O3}/>` +
      `<circle cx="200" cy="344" r="10" fill="#ffd24a" ${O3}/><circle cx="200" cy="376" r="10" fill="#ffd24a" ${O3}/>`,
    front:
      RING +
      defs(lg('grn2', '#47c26a', '#238a45')) +
      `<path d="M134 162L78 118L136 218Z" fill="#fbd7b4" ${O3}/><path d="M130 168L98 140L132 196Z" fill="#f2a98a" opacity=".6"/>` +
      `<path d="M266 162L322 118L264 218Z" fill="#fbd7b4" ${O3}/><path d="M270 168L302 140L268 196Z" fill="#f2a98a" opacity=".6"/>` +
      `<path d="M108 118Q144 50 232 8Q252 68 292 118Z" fill="url(#grn2)" ${O}/>` +
      SHINE('M134 104C152 74 186 48 212 34C190 66 176 86 170 106Z', 0.3) +
      `<rect x="102" y="98" width="196" height="30" rx="15" fill="#e0383e" ${O}/>` +
      `<path d="M138 102l16 22M178 102l16 22M218 102l16 22M258 102l16 22" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".9"/>` +
      `<circle cx="232" cy="10" r="15" fill="#ffd24a" ${O3}/>` +
      sparkle(64, 70, 11) +
      sparkle(344, 84, 9),
  },

  // ------------------------------------------------------------ Mrs. Claus
  {
    kind: 'svg',
    id: 'mrs-claus',
    label: 'サンタさんの奥さん',
    back:
      defs(lg('dress', '#e0455a', '#b82a3c')) +
      `<circle cx="116" cy="196" r="52" fill="#eceef6" ${O}/><circle cx="284" cy="196" r="52" fill="#eceef6" ${O}/>` +
      `<circle cx="140" cy="140" r="38" fill="#eceef6" ${O}/><circle cx="260" cy="140" r="38" fill="#eceef6" ${O}/>` +
      `<circle cx="200" cy="88" r="46" fill="#eceef6" ${O}/>` +
      `<path d="M54 400C54 316 124 266 200 266s146 50 146 134z" fill="url(#dress)" ${O}/>` +
      `<path d="M148 272Q200 338 252 272L268 400L132 400Z" fill="#fff" ${O3}/>` +
      `<path d="M200 330c-10-12-26-2-18 12l18 20 18-20c8-14-8-24-18-12z" fill="#e0455a" ${O3}/>`,
    front:
      RING +
      defs(lg('hat3', '#e0455a', '#b82a3c')) +
      `<path d="M120 112Q132 40 200 34Q268 40 280 112Z" fill="url(#hat3)" ${O}/>` +
      `<rect x="106" y="94" width="188" height="34" rx="17" fill="#fff" ${O}/>` +
      `<circle cx="200" cy="34" r="17" fill="#fff" ${O}/>` +
      `<g transform="translate(262 100)"><circle r="8" fill="#2f9e4f" ${O3}/><circle cx="14" cy="6" r="7" fill="#2f9e4f" ${O3}/><circle cx="6" cy="14" r="5" fill="#e5252a" ${O3}/></g>` +
      `<g fill="none" stroke="#c98a2a" stroke-width="6"><circle cx="170" cy="172" r="22"/><circle cx="230" cy="172" r="22"/><path d="M192 172h16M148 168l-14-6M252 168l14-6"/></g>` +
      `<g fill="#fff" opacity=".18"><circle cx="170" cy="172" r="21"/><circle cx="230" cy="172" r="21"/></g>`,
  },

  // ---------------------------------------------------------- Gingerbread
  {
    kind: 'svg',
    id: 'gingerbread',
    label: 'ジンジャーブレッド',
    back:
      defs(lg('cookie', '#d99650', '#b56f33')) +
      `<ellipse cx="82" cy="326" rx="48" ry="26" transform="rotate(-32 82 326)" fill="url(#cookie)" ${O}/>` +
      `<ellipse cx="318" cy="326" rx="48" ry="26" transform="rotate(32 318 326)" fill="url(#cookie)" ${O}/>` +
      `<ellipse cx="200" cy="352" rx="94" ry="82" fill="url(#cookie)" ${O}/>` +
      `<circle cx="200" cy="185" r="116" fill="url(#cookie)" ${O}/>` +
      `<circle cx="200" cy="185" r="104" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="1 15" stroke-linecap="round"/>` +
      `<path d="M52 312q10 8 20 0t20 0M308 312q10 8 20 0t20 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>` +
      `<circle cx="200" cy="322" r="12" fill="#e0383e" ${O3}/><circle cx="200" cy="356" r="12" fill="#2f9e4f" ${O3}/><circle cx="200" cy="388" r="11" fill="#3a7bd5" ${O3}/>` +
      `<path d="M150 296q50 30 100 0" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`,
    front:
      `<ellipse cx="200" cy="185" rx="68" ry="84" fill="none" stroke="#fff" stroke-width="9" stroke-dasharray="1 15" stroke-linecap="round"/>` +
      `<ellipse cx="200" cy="185" rx="75" ry="91" fill="none" stroke="#b56f33" stroke-width="4" opacity=".5"/>` +
      sparkle(88, 80, 13) +
      sparkle(318, 262, 11),
  },

  // ---------------------------------------------------------------- Angel
  {
    kind: 'svg',
    id: 'angel',
    label: 'クリスマスの天使',
    back:
      defs(lg('wing', '#ffffff', '#dfe8fb'), lg('robe', '#ffffff', '#e6ecfa'), GOLD) +
      [-1, 1]
        .map((s) => {
          const t = (x: number) => (s === -1 ? x : 400 - x);
          return (
            `<path d="M${t(150)} 296C${t(60)} 280 ${t(8)} 196 ${t(30)} 108C${t(54)} 138 ${t(70)} 150 ${t(86)} 168C${t(82)} 138 ${t(98)} 118 ${t(118)} 104C${t(116)} 150 ${t(140)} 200 ${t(160)} 232Z" fill="url(#wing)" ${O}/>` +
            `<path d="M${t(60)} 160Q${t(90)} 210 ${t(130)} 250M${t(84)} 130Q${t(106)} 180 ${t(140)} 226" fill="none" stroke="#c4d2f0" stroke-width="4" stroke-linecap="round"/>`
          );
        })
        .join('') +
      `<path d="M72 400C72 320 132 270 200 270s128 50 128 130z" fill="url(#robe)" ${O}/>` +
      `<path d="M140 298Q200 346 260 298" fill="none" stroke="url(#gold)" stroke-width="10" stroke-linecap="round"/>`,
    front:
      RING +
      defs(GOLD) +
      `<ellipse cx="200" cy="80" rx="60" ry="15" fill="none" stroke="${INK}" stroke-width="17"/><ellipse cx="200" cy="80" rx="60" ry="15" fill="none" stroke="url(#gold)" stroke-width="10"/>` +
      `<ellipse cx="200" cy="80" rx="74" ry="24" fill="#ffe27a" opacity=".2"/>` +
      sparkle(110, 70, 13, '#ffe27a') +
      sparkle(300, 52, 11, '#ffe27a') +
      sparkle(78, 150, 9) +
      sparkle(330, 140, 12),
  },

  // ----------------------------------------------------------------- Tree
  {
    kind: 'svg',
    id: 'tree',
    label: 'クリスマスツリー',
    back:
      defs(lg('t1', '#52b36d', '#2f8f4e'), lg('t2', '#47a463', '#27794a'), lg('t3', '#3c9457', '#1f6a3f')) +
      `<path d="M200 28C170 70 120 130 62 190Q80 214 120 206Q150 222 200 206Q250 222 280 206Q320 214 338 190C280 130 230 70 200 28Z" fill="url(#t1)" ${O}/>` +
      `<path d="M200 96C160 150 96 214 40 292Q64 316 110 304Q150 322 200 304Q250 322 290 304Q336 316 360 292C304 214 240 150 200 96Z" fill="url(#t2)" ${O}/>` +
      `<path d="M200 190C150 252 80 314 22 398H378C320 314 250 252 200 190Z" fill="url(#t3)" ${O}/>`,
    front:
      defs(GOLD) +
      star(200, 28, 28) +
      `<path d="M70 296Q200 352 334 288" fill="none" stroke="#ffe27a" stroke-width="7" stroke-dasharray="1 13" stroke-linecap="round"/>` +
      [
        [100, 262, '#e0383e'],
        [304, 252, '#ffd24a'],
        [76, 352, '#3a7bd5'],
        [328, 346, '#e0383e'],
        [148, 338, '#ffd24a'],
        [254, 368, '#3a7bd5'],
        [130, 214, '#ffd24a'],
        [272, 212, '#e0383e'],
        [60, 384, '#ffd24a'],
        [346, 382, '#3a7bd5'],
      ]
        .map(
          ([x, y, c]) =>
            `<circle cx="${x}" cy="${y}" r="13" fill="${c}" ${O3}/><circle cx="${Number(x) - 4}" cy="${Number(y) - 4}" r="3.6" fill="#fff" opacity=".75"/>`,
        )
        .join('') +
      sparkle(60, 110, 12),
  },

  // ------------------------------------------------------------- Penguin
  {
    kind: 'svg',
    id: 'penguin',
    label: 'ペンギン',
    back:
      defs(lg('pg', '#46506a', '#232a3c')) +
      `<ellipse cx="94" cy="334" rx="24" ry="56" transform="rotate(25 94 334)" fill="url(#pg)" ${O}/>` +
      `<ellipse cx="306" cy="334" rx="24" ry="56" transform="rotate(-25 306 334)" fill="url(#pg)" ${O}/>` +
      `<ellipse cx="160" cy="392" rx="36" ry="13" fill="#f59a2c" ${O3}/><ellipse cx="240" cy="392" rx="36" ry="13" fill="#f59a2c" ${O3}/>` +
      `<ellipse cx="200" cy="340" rx="108" ry="86" fill="url(#pg)" ${O}/>` +
      `<ellipse cx="200" cy="360" rx="64" ry="64" fill="#fffaf0" ${O3}/>` +
      `<circle cx="200" cy="185" r="112" fill="url(#pg)" ${O}/>` +
      SHINE('M120 120C132 92 160 76 184 74C158 90 142 112 138 140Z', 0.22),
    front:
      RING +
      defs(lg('bn', '#e8505a', '#c0242b')) +
      `<path d="M114 112Q116 44 200 38Q284 44 286 112Z" fill="url(#bn)" ${O}/>` +
      `<path d="M146 66l-8 42M190 52l-2 56M236 54l6 54" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".6"/>` +
      `<rect x="104" y="98" width="192" height="30" rx="14" fill="#fff" ${O}/>` +
      `<circle cx="200" cy="36" r="17" fill="#fff" ${O}/>` +
      `<path d="M112 268Q200 306 288 268L296 298Q200 336 104 298Z" fill="#4b8de8" ${O}/>` +
      `<path d="M152 286l6 38M214 296l2 40" stroke="#fff" stroke-width="9" stroke-linecap="round"/>` +
      sparkle(76, 110, 11) +
      sparkle(326, 90, 10),
  },

  // ------------------------------------------------------------- Gift box
  {
    kind: 'svg',
    id: 'gift',
    label: 'プレゼントボックス',
    back:
      defs(lg('box', '#f0524f', '#c0242b')) +
      `<rect x="88" y="286" width="224" height="114" rx="8" fill="url(#box)" ${O}/>` +
      `<rect x="186" y="286" width="28" height="114" fill="#ffd24a" ${O3}/>` +
      `<circle cx="140" cy="340" r="6" fill="#fff" opacity=".7"/><circle cx="260" cy="350" r="6" fill="#fff" opacity=".7"/><circle cx="126" cy="372" r="4" fill="#fff" opacity=".7"/><circle cx="276" cy="318" r="4" fill="#fff" opacity=".7"/>`,
    front:
      RING +
      defs(lg('lid', '#d83a3d', '#a81c25'), GOLD) +
      `<rect x="72" y="262" width="256" height="40" rx="10" fill="url(#lid)" ${O}/>` +
      `<rect x="186" y="262" width="28" height="40" fill="#ffd24a" ${O3}/>` +
      `<path d="M200 102C150 24 90 54 122 102C146 122 180 112 200 102Z" fill="url(#gold)" ${O}/>` +
      `<path d="M200 102C250 24 310 54 278 102C254 122 220 112 200 102Z" fill="url(#gold)" ${O}/>` +
      `<path d="M200 102L158 142M200 102L242 142" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" fill="none"/>` +
      SHINE('M134 82C146 62 164 56 178 60C160 70 148 84 146 96Z', 0.5) +
      `<circle cx="200" cy="102" r="16" fill="#f0a921" ${O3}/>` +
      sparkle(74, 120, 12) +
      sparkle(332, 92, 11),
  },

  // ------------------------------------------- Sticker-based (photo style)
  { kind: 'sticker', id: 'st-santa', label: 'かわいいサンタ', src: '/stickers/santa.webp', layer: 'over', face: { cx: 200, cy: 208, rx: 70 } },
  { kind: 'sticker', id: 'st-santa-face', label: 'ひげサンタ', src: '/stickers/santa-face.webp', layer: 'over', face: { cx: 198, cy: 208, rx: 56 } },
  { kind: 'sticker', id: 'st-reindeer', label: 'トナカイくん', src: '/stickers/reindeer.webp', layer: 'over', face: { cx: 192, cy: 188, rx: 62 } },
  { kind: 'sticker', id: 'st-snowman', label: '雪だるま(水彩)', src: '/stickers/snowman.webp', layer: 'over', face: { cx: 206, cy: 150, rx: 50 } },
  { kind: 'sticker', id: 'st-snowman-beanie', label: 'ニット帽の雪だるま', src: '/stickers/snowman-beanie.webp', layer: 'over', face: { cx: 196, cy: 208, rx: 58 } },
  { kind: 'sticker', id: 'st-penguin', label: 'イルミネーションペンギン', src: '/stickers/penguin.webp', layer: 'over', face: { cx: 200, cy: 158, rx: 50 } },
  { kind: 'sticker', id: 'st-star', label: 'サンタ帽の星', src: '/stickers/star.webp', layer: 'over', face: { cx: 200, cy: 282, rx: 62 } },
  { kind: 'sticker', id: 'st-gingerbread', label: 'ジンジャーマン', src: '/stickers/gingerbread.webp', layer: 'over', face: { cx: 193, cy: 92, rx: 42 } },
  { kind: 'sticker', id: 'st-gingerbread-hat', label: 'シルクハットのジンジャーマン', src: '/stickers/gingerbread-hat.webp', layer: 'over', face: { cx: 178, cy: 140, rx: 42 } },
  { kind: 'sticker', id: 'st-santa-hat', label: 'サンタ帽をかぶる', src: '/stickers/santa-hat.webp', layer: 'under', art: { x: 76, y: 6, w: 250 }, face: { cx: 200, cy: 246, rx: 84 } },
  { kind: 'sticker', id: 'st-beanie', label: 'ニット帽をかぶる', src: '/stickers/beanie.webp', layer: 'under', art: { x: 98, y: -14, w: 204 }, face: { cx: 200, cy: 268, rx: 82 } },
  { kind: 'sticker', id: 'st-gift', label: 'プレゼントの中から', src: '/stickers/gift.webp', layer: 'under', art: { x: 66, y: 128, w: 268 }, face: { cx: 200, cy: 118, rx: 66 } },
  { kind: 'sticker', id: 'st-cocoa', label: 'ココアカップから', src: '/stickers/cocoa.webp', layer: 'under', art: { x: 52, y: 130, w: 296 }, face: { cx: 190, cy: 122, rx: 60 } },
];

// ---------- rendering ----------
const svgUrl = (inner: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="800" height="800">${inner}</svg>`,
  )}`;

const imageCache = new Map<string, Promise<HTMLImageElement>>();
function loadImage(key: string, src: string): Promise<HTMLImageElement> {
  let p = imageCache.get(key);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image failed: ' + key));
      img.src = src;
    });
    imageCache.set(key, p);
  }
  return p;
}
const loadSvg = (inner: string) => loadImage(`svg:${inner}`, svgUrl(inner));

/** Face photo size: the oval's bounding box, so it drops straight into the costume's face hole. */
export const FACE_PX = { w: 272, h: Math.round(272 * FACE_RATIO) };

/**
 * Cuts the guest's face out of a camera frame (or photo) with the on-screen oval guide.
 * `boxW` x `boxH` is the preview box the source is shown in with object-fit: cover; the oval is
 * centred horizontally at `oval.cy` (fraction of the height) with half-width `oval.rx` (fraction of the width).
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
  const ry = rx * FACE_RATIO;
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

function toDataUrl(c: HTMLCanvasElement) {
  const data = c.toDataURL('image/webp', 0.88);
  return data.startsWith('data:image/webp') ? data : c.toDataURL('image/png');
}

/** Face + costume flattened into one transparent image. */
export async function composeSelfie(face: HTMLCanvasElement, costume: Costume, px = 384): Promise<string> {
  const c = document.createElement('canvas');
  c.width = px;
  c.height = px;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  const k = px / 400;

  if (costume.kind === 'none') {
    const h = px * 0.94;
    const w = (h * face.width) / face.height;
    ctx.drawImage(face, (px - w) / 2, (px - h) / 2, w, h);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = px * 0.014;
    ctx.beginPath();
    ctx.ellipse(px / 2, px / 2, w / 2 - ctx.lineWidth / 2, h / 2 - ctx.lineWidth / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    return toDataUrl(c);
  }

  if (costume.kind === 'svg') {
    const [back, front] = await Promise.all([loadSvg(costume.back), loadSvg(costume.front)]);
    ctx.drawImage(back, 0, 0, px, px);
    ctx.drawImage(face, (FACE.cx - FACE.rx) * k, (FACE.cy - FACE.ry) * k, FACE.rx * 2 * k, FACE.ry * 2 * k);
    ctx.drawImage(front, 0, 0, px, px);
    return toDataUrl(c);
  }

  // sticker
  const img = await loadImage(costume.src, costume.src);
  let dx: number;
  let dy: number;
  let dw: number;
  let dh: number;
  if (costume.art) {
    dw = costume.art.w;
    dh = (costume.art.w * img.naturalHeight) / img.naturalWidth;
    dx = costume.art.x;
    dy = costume.art.y;
  } else {
    const s = Math.min(400 / img.naturalWidth, 400 / img.naturalHeight) * 0.96;
    dw = img.naturalWidth * s;
    dh = img.naturalHeight * s;
    dx = (400 - dw) / 2;
    dy = (400 - dh) / 2;
  }
  const rx = costume.face.rx;
  const ry = rx * FACE_RATIO;
  const drawFace = () => {
    ctx.drawImage(face, (costume.face.cx - rx) * k, (costume.face.cy - ry) * k, rx * 2 * k, ry * 2 * k);
  };
  const drawArt = () => ctx.drawImage(img, dx * k, dy * k, dw * k, dh * k);
  if (costume.layer === 'over') {
    drawArt();
    drawFace();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4 * k;
    ctx.beginPath();
    ctx.ellipse(costume.face.cx * k, costume.face.cy * k, (rx - 2) * k, (ry - 2) * k, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    drawFace();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5 * k;
    ctx.beginPath();
    ctx.ellipse(costume.face.cx * k, costume.face.cy * k, (rx - 2.5) * k, (ry - 2.5) * k, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawArt();
  }
  return toDataUrl(c);
}
