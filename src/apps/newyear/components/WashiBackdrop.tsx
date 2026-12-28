import React, { useMemo } from 'react';
import type { StageThemeId } from '../types/christmas';
import { useStageTheme } from '../lib/stageTheme';
import { rng } from './StageBackdrop';

/**
 * Traditional Japanese New Year backdrop, drawn once as SVG:
 * 初日の出 (sun + slow rays) behind 富士山, 金雲 (gold clouds), 七宝 pattern, washi grain and a gold frame.
 */
interface Look {
  sky: [string, string, string]; // top, middle, horizon
  sun: [string, string]; // core, glow
  far: string;
  fuji: string;
  fujiShade: string;
  snow: string;
  cloud: [string, string];
  pattern: string;
  patternOpacity: number;
  frame: string;
  stars: boolean;
  vignette: string;
  wave: [string, string];
}

const LOOKS: Record<StageThemeId, Look> = {
  hatsuhinode: {
    sky: ['#0f1f40', '#27467f', '#e08a5a'],
    sun: ['#fff1c2', '#ffb347'],
    far: '#2b4b86',
    fuji: '#14284d',
    fujiShade: '#0d1c3a',
    snow: '#e6eefb',
    cloud: ['#f9dc92', '#c9923a'],
    pattern: '#f6d98a',
    patternOpacity: 0.09,
    frame: '#f6d98a',
    stars: true,
    vignette: '0,0,0',
    wave: ['#1b3768', '#f6d98a'],
  },
  'shu-gold': {
    sky: ['#6e1218', '#b02a27', '#e8793a'],
    sun: ['#fff0bf', '#ffb43b'],
    far: '#a8302a',
    fuji: '#6a1519',
    fujiShade: '#4b0e14',
    snow: '#fde9c9',
    cloud: ['#f9dc92', '#c9923a'],
    pattern: '#f6d98a',
    patternOpacity: 0.12,
    frame: '#f6d98a',
    stars: false,
    vignette: '40,0,4',
    wave: ['#7d161d', '#f3d9a4'],
  },
  'sakura-haru': {
    sky: ['#d9628d', '#ef9bb7', '#ffd9bf'],
    sun: ['#fffaf0', '#ffd0a8'],
    far: '#e58aa9',
    fuji: '#a8446b',
    fujiShade: '#8a3156',
    snow: '#fff2f6',
    cloud: ['#fff0c9', '#ecc27a'],
    pattern: '#ffffff',
    patternOpacity: 0.16,
    frame: '#fff0c9',
    stars: false,
    vignette: '90,10,50',
    wave: ['#c4547d', '#fff0f5'],
  },
  'shiro-ume': {
    sky: ['#f3e7d4', '#fbf3e6', '#fffaf0'],
    sun: ['#d8342e', '#e8574a'],
    far: '#d9dee8',
    fuji: '#8f9bb3',
    fujiShade: '#7a869f',
    snow: '#ffffff',
    cloud: ['#f1d594', '#d6a84e'],
    pattern: '#c8302b',
    patternOpacity: 0.07,
    frame: '#c9a24a',
    stars: false,
    vignette: '120,80,40',
    wave: ['#2f5d8f', '#ffffff'],
  },
};

const W = 1600;
const H = 900;
const SUN = { x: 800, y: 372, r: 118 };

/** One band of 金雲: a flat bar with scalloped bumps along the top. */
function cloudPath(x: number, y: number, w: number, h: number, rand: () => number): string {
  const bumps = Math.max(2, Math.round(w / 90));
  let d = `M ${x} ${y + h} L ${x} ${y + h * 0.45}`;
  const step = w / bumps;
  for (let i = 0; i < bumps; i++) {
    const bx = x + i * step;
    const lift = h * (0.5 + rand() * 0.5);
    d += ` Q ${bx + step * 0.5} ${y - lift} ${bx + step} ${y + h * 0.45}`;
  }
  d += ` L ${x + w} ${y + h} Z`;
  return d;
}

export function WashiBackdrop({ fixed = false }: { fixed?: boolean }) {
  const { palette } = useStageTheme();
  const look = LOOKS[palette.id] ?? LOOKS['shu-gold'];

  const stars = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 46 }, () => ({ x: r() * W, y: r() * 300, s: 0.8 + r() * 1.8, o: 0.3 + r() * 0.6 }));
  }, []);

  // 霞: a few long, flat bands of haze that fade out at both ends
  const hazes: [number, number, number, number][] = [
    [160, 268, 520, 20],
    [1000, 316, 480, 18],
    [420, 556, 760, 26],
  ];

  const rays = useMemo(() => {
    const n = 28;
    const R = 1500;
    return Array.from({ length: n }, (_, i) => {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = a0 + (Math.PI * 2) / n / 2.2;
      const p = (a: number) => `${SUN.x + Math.cos(a) * R},${SUN.y + Math.sin(a) * R}`;
      return `${SUN.x},${SUN.y} ${p(a0)} ${p(a1)}`;
    });
  }, []);

  const id = `wb-${palette.id}`;
  const horizonY = 640;

  return (
    <div className={`${fixed ? 'fixed' : 'absolute'} inset-0 overflow-hidden pointer-events-none`} aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={look.sky[0]} />
            <stop offset="0.55" stopColor={look.sky[1]} />
            <stop offset="1" stopColor={look.sky[2]} />
          </linearGradient>
          <radialGradient id={`${id}-glow`} cx={SUN.x / W} cy={SUN.y / H} r="0.55" gradientUnits="objectBoundingBox">
            <stop offset="0" stopColor={look.sun[1]} stopOpacity="0.75" />
            <stop offset="0.35" stopColor={look.sun[1]} stopOpacity="0.28" />
            <stop offset="1" stopColor={look.sun[1]} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-sun`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={look.sun[0]} />
            <stop offset="1" stopColor={look.sun[1]} />
          </radialGradient>
          <linearGradient id={`${id}-ray`} gradientUnits="userSpaceOnUse" x1={SUN.x} y1={SUN.y} x2={SUN.x} y2={SUN.y + 900}>
            <stop offset="0" stopColor={look.sun[0]} stopOpacity="0.24" />
            <stop offset="1" stopColor={look.sun[0]} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${id}-haze`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={look.cloud[0]} stopOpacity="0" />
            <stop offset="0.25" stopColor={look.cloud[0]} stopOpacity="0.42" />
            <stop offset="0.75" stopColor={look.cloud[0]} stopOpacity="0.42" />
            <stop offset="1" stopColor={look.cloud[0]} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${id}-mist`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={look.sky[2]} stopOpacity="0" />
            <stop offset="1" stopColor={look.sky[2]} stopOpacity="0.55" />
          </linearGradient>
          <pattern id={`${id}-shippo`} width="64" height="64" patternUnits="userSpaceOnUse">
            <g fill="none" stroke={look.pattern} strokeWidth="1.4">
              <circle cx="0" cy="0" r="45.25" />
              <circle cx="64" cy="0" r="45.25" />
              <circle cx="0" cy="64" r="45.25" />
              <circle cx="64" cy="64" r="45.25" />
            </g>
          </pattern>
          <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.7" stopColor="#fff" stopOpacity="0.5" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={`${id}-patmask`}>
            <rect width={W} height={H} fill={`url(#${id}-fade)`} />
          </mask>
          <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
            <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.27  0 0 0 0 0.18  0 0 0 0.55 0" />
          </filter>
          <radialGradient id={`${id}-vig`} cx="0.5" cy="0.45" r="0.75">
            <stop offset="0.55" stopColor={`rgb(${look.vignette})`} stopOpacity="0" />
            <stop offset="1" stopColor={`rgb(${look.vignette})`} stopOpacity="0.45" />
          </radialGradient>
        </defs>

        <rect width={W} height={H} fill={`url(#${id}-sky)`} />

        {look.stars &&
          stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff7dc" opacity={s.o} />)}

        {/* 七宝 pattern, fading toward the horizon */}
        <rect width={W} height={H} fill={`url(#${id}-shippo)`} opacity={look.patternOpacity * 1.6} mask={`url(#${id}-patmask)`} />

        {/* sunrise rays + glow */}
        <g style={{ transformOrigin: `${SUN.x}px ${SUN.y}px`, animation: 'ny-rays 240s linear infinite' }}>
          {rays.map((pts, i) => (
            <polygon key={i} points={pts} fill={`url(#${id}-ray)`} />
          ))}
        </g>
        <circle cx={SUN.x} cy={SUN.y} r={560} fill={`url(#${id}-glow)`} />
        <circle cx={SUN.x} cy={SUN.y} r={SUN.r + 22} fill={look.sun[1]} opacity="0.28" />
        <circle cx={SUN.x} cy={SUN.y} r={SUN.r} fill={`url(#${id}-sun)`} />

        {/* distant hills */}
        <path
          d={`M -20 ${horizonY} C 160 560 300 600 470 590 C 600 580 700 640 800 650 C 960 600 1120 560 1280 590 C 1420 612 1520 560 1620 580 L 1620 ${H} L -20 ${H} Z`}
          fill={look.far}
          opacity="0.75"
        />

        {/* 富士山 */}
        <path
          d={`M 190 ${H} C 420 760 600 560 718 452 Q 800 392 882 452 C 1000 560 1180 760 1410 ${H} Z`}
          fill={look.fuji}
        />
        <path
          d={`M 800 392 Q 882 452 1000 560 C 1100 650 1250 760 1410 ${H} L 1180 ${H} C 1060 700 940 560 860 470 Z`}
          fill={look.fujiShade}
          opacity="0.55"
        />
        {/* snow cap */}
        <path
          d="M 718 452 Q 800 392 882 452 L 862 466 L 838 440 L 812 480 L 790 444 L 764 478 L 740 446 Z"
          fill={look.snow}
          opacity="0.95"
        />
        <path d="M 640 520 C 690 500 740 540 790 510 C 830 490 870 530 930 510 C 960 540 980 560 990 580 C 900 560 860 590 800 570 C 740 585 690 560 640 520 Z" fill={look.snow} opacity="0.18" />

        {/* mist at the foot of the mountain */}
        <rect x="0" y="560" width={W} height="340" fill={`url(#${id}-mist)`} />

        {/* 金雲 */}
        {hazes.map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} rx={h / 2} fill={`url(#${id}-haze)`} />
        ))}

        <rect width={W} height={H} fill={`url(#${id}-vig)`} />
        <rect width={W} height={H} filter={`url(#${id}-grain)`} opacity={look.stars ? 0.22 : 0.3} style={{ mixBlendMode: 'multiply' }} />
      </svg>

      {/* gold double frame, like a mounted screen */}
      <div className="absolute inset-2 rounded-[4px]" style={{ border: `1px solid ${look.frame}`, opacity: 0.45 }} />
      <div className="absolute inset-[14px] rounded-[2px]" style={{ border: `1px solid ${look.frame}`, opacity: 0.22 }} />
    </div>
  );
}


/**
 * 青海波: rows of overlapping wave arcs along the bottom edge. Rows grow larger toward the viewer,
 * each row undulates gently, and the last row is cut by the screen edge so only its top half shows.
 */
const WAVE_H = 260;
const WAVE_ROWS: { r: number; top: number; amp: number; len: number; ph: number }[] = [
  { r: 30, top: 14, amp: 5, len: 640, ph: 0.4 },
  { r: 40, top: 44, amp: 6, len: 760, ph: 1.9 },
  { r: 52, top: 82, amp: 8, len: 880, ph: 3.1 },
  { r: 68, top: 128, amp: 9, len: 980, ph: 0.9 },
  { r: 92, top: 186, amp: 10, len: 1100, ph: 2.4 },
];

export function WaveBand({ height, width }: { height: number; width: number }) {
  const { palette } = useStageTheme();
  const look = LOOKS[palette.id] ?? LOOKS['shu-gold'];
  const [base, line] = look.wave;
  const id = `wv-${palette.id}`;
  // Draw in a coordinate space whose scale matches the on-screen height, so nothing is cropped.
  const vbW = Math.max(320, Math.round((width * WAVE_H) / Math.max(40, height)));

  const rows = useMemo(
    () =>
      WAVE_ROWS.map((row, ri) => {
        const step = row.r * 1.45;
        const circles: React.ReactElement[] = [];
        for (let x = -row.r, k = 0; x < vbW + row.r; x += step, k++) {
          const wave = Math.sin((x / row.len) * Math.PI * 2 + row.ph);
          // the last row only ever moves down, so its centres stay on/below the screen edge (half circles)
          const dy = ri === WAVE_ROWS.length - 1 ? row.amp * (1 + wave) * 0.5 : row.amp * wave;
          const cy = row.top + row.r + dy;
          [1, 0.76, 0.52, 0.28].forEach((m, j) =>
            circles.push(
              <circle
                key={`${k}-${j}`}
                cx={x}
                cy={cy}
                r={row.r * m}
                fill={base}
                stroke={line}
                strokeOpacity={0.55 + ri * 0.06}
                strokeWidth={1 + ri * 0.35}
              />,
            ),
          );
        }
        // each row drifts slowly side to side and bobs a little, out of step with its neighbours
        return (
          <g
            key={ri}
            className="ny-wave"
            style={
              {
                '--wx': `${6 + ri * 2.5}px`,
                '--wy': `${1.2 + ri * 0.5}px`,
                animation: `ny-wave ${6.5 + ri * 1.1}s ease-in-out ${-ri * 1.9}s infinite`,
              } as React.CSSProperties
            }
          >
            {circles}
          </g>
        );
      }),
    [base, line, vbW],
  );

  return (
    <div className="absolute left-0 right-0 bottom-0 pointer-events-none select-none" style={{ height }} aria-hidden="true">
      <svg className="h-full w-full" viewBox={`0 0 ${vbW} ${WAVE_H}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`${id}-deep`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.32" />
          </linearGradient>
        </defs>
        {rows}
        <rect width={vbW} height={WAVE_H} fill={`url(#${id}-deep)`} />
      </svg>
    </div>
  );
}
