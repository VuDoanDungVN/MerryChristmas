import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { CardStyle, StageThemeId } from '../types/christmas';

/** Colours of one カラーテーマ, used by the big screen, the submit page and the vote page. */
export interface ThemePalette {
  id: StageThemeId;
  isLight: boolean;
  /** Page background: radial gradient stops (centre, middle, edge). */
  bg: [string, string, string];
  /** Message card / dialog surface. */
  card: string;
  cardText: string;
  cardBorder: string;
  /** Buttons, selected chips. */
  accent: string;
  /** Text colour on top of `accent`. */
  accentText: string;
  /** Small highlight text (gold on dark themes, crimson on ivory). */
  highlight: string;
  /** Text sitting directly on the page background. */
  onBg: string;
  onBgSoft: string;
  /** Ranking panel / sticky headers. */
  panelBg: string;
  panelBorder: string;
  panelHead: string;
  /** "r, g, b" of the veil laid over the stage while a wish is in the spotlight. */
  scrim: string;
}

export const THEME_PALETTES: Record<StageThemeId, ThemePalette> = {
  hatsuhinode: {
    id: 'hatsuhinode',
    isLight: false,
    bg: ['#3d63a0', '#2b4c7e', '#1a3157'],
    card: '#14264a',
    cardText: '#fff9ec',
    cardBorder: '#f6d98a',
    accent: '#F6B93B',
    accentText: '#14264a',
    highlight: '#ffd98a',
    onBg: '#fff9ec',
    onBgSoft: 'rgba(255,249,236,0.84)',
    panelBg: 'linear-gradient(180deg, rgba(12,26,56,0.84), rgba(12,26,56,0.66))',
    panelBorder: 'rgba(246,217,138,0.5)',
    panelHead: 'rgba(246,185,59,0.2)',
    scrim: '12,26,56',
  },
  'shu-gold': {
    id: 'shu-gold',
    isLight: false,
    bg: ['#c8302b', '#a3231f', '#7e1a1d'],
    card: '#4a141b',
    cardText: '#fff7ee',
    cardBorder: '#f3d9a4',
    accent: '#F5C26B',
    accentText: '#3a0d12',
    highlight: '#ffe08a',
    onBg: '#fff7ee',
    onBgSoft: 'rgba(255,247,238,0.84)',
    panelBg: 'linear-gradient(180deg, rgba(60,10,16,0.84), rgba(60,10,16,0.66))',
    panelBorder: 'rgba(243,217,164,0.5)',
    panelHead: 'rgba(245,194,107,0.22)',
    scrim: '60,10,16',
  },
  'sakura-haru': {
    id: 'sakura-haru',
    isLight: false,
    bg: ['#f2a9c1', '#e58aa9', '#cf6f93'],
    card: '#6b2646',
    cardText: '#fff4f8',
    cardBorder: '#ffd0e0',
    accent: '#FFE0EA',
    accentText: '#5a1f3a',
    highlight: '#ffd0e0',
    onBg: '#fffafc',
    onBgSoft: 'rgba(255,250,252,0.86)',
    panelBg: 'linear-gradient(180deg, rgba(94,28,60,0.84), rgba(94,28,60,0.66))',
    panelBorder: 'rgba(255,208,224,0.5)',
    panelHead: 'rgba(255,208,224,0.2)',
    scrim: '94,28,60',
  },
  'shiro-ume': {
    id: 'shiro-ume',
    isLight: true,
    bg: ['#fffdf7', '#f8efe4', '#efe2cf'],
    card: '#fffdf9',
    cardText: '#3b1a1a',
    cardBorder: '#c8302b',
    accent: '#c8302b',
    accentText: '#ffffff',
    highlight: '#c8302b',
    onBg: '#3b1a1a',
    onBgSoft: 'rgba(59,26,26,0.72)',
    panelBg: 'linear-gradient(180deg, rgba(255,253,249,0.95), rgba(250,243,232,0.9))',
    panelBorder: 'rgba(200,48,43,0.35)',
    panelHead: 'rgba(200,48,43,0.1)',
    scrim: '255,248,236',
  },
};

export function isThemeId(v: unknown): v is StageThemeId {
  return typeof v === 'string' && v in THEME_PALETTES;
}

export function bgGradient(p: ThemePalette, at = '50% 35%'): string {
  return `radial-gradient(ellipse at ${at}, ${p.bg[0]} 0%, ${p.bg[1]} 55%, ${p.bg[2]} 100%)`;
}

/** Shape of the message card for each メッセージカードのスタイル. */
export interface CardStyleTokens {
  /** Multiplies the card's corner radius. */
  radiusMul: number;
}

export const CARD_STYLE_TOKENS: Record<CardStyle, CardStyleTokens> = {
  editorial: { radiusMul: 0.5 },
  glass: { radiusMul: 1 },
  ornament: { radiusMul: 1.7 },
};

interface ThemeCtx {
  palette: ThemePalette;
  cardStyle: CardStyle;
}

const Ctx = createContext<ThemeCtx>({ palette: THEME_PALETTES['shu-gold'], cardStyle: 'editorial' });

export const useStageTheme = () => useContext(Ctx);

/** `?theme=shu-gold` / `?cardStyle=glass` in the URL preview a look without saving it. */
function previewOverride(): { theme: StageThemeId | null; cardStyle: CardStyle | null } {
  if (typeof window === 'undefined') return { theme: null, cardStyle: null };
  const q = new URLSearchParams(window.location.search);
  const t = q.get('theme');
  const c = q.get('cardStyle');
  return {
    theme: isThemeId(t) ? t : null,
    cardStyle: c === 'editorial' || c === 'glass' || c === 'ornament' ? c : null,
  };
}

/** 時間帯で自動的に切り替わるカラーテーマ (from → next entry's `from`, wraps around midnight). */
export const THEME_SCHEDULE: { id: StageThemeId; from: number; label: string }[] = [
  { id: 'hatsuhinode', from: 6 * 60, label: '6:00 – 10:59' },
  { id: 'shu-gold', from: 11 * 60, label: '11:00 – 12:59' },
  { id: 'sakura-haru', from: 13 * 60, label: '13:00 – 15:59' },
  { id: 'shiro-ume', from: 16 * 60, label: '16:00 – 翌5:59' },
];

export function themeForMinutes(min: number): StageThemeId {
  let pick: StageThemeId = 'shiro-ume';
  for (const s of THEME_SCHEDULE) if (min >= s.from) pick = s.id;
  return min < THEME_SCHEDULE[0].from ? 'shiro-ume' : pick;
}

/** `?time=12:59` in the URL fakes the clock (to preview the switch). */
function useClockMinutes(enabled: boolean): number {
  const read = () => {
    const q = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('time') : null;
    const m = q && /^(\d{1,2}):(\d{2})$/.exec(q);
    if (m) return Number(m[1]) * 60 + Number(m[2]);
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  };
  const [min, setMin] = useState(read);
  useEffect(() => {
    if (!enabled || new URLSearchParams(window.location.search).get('time')) return;
    setMin(read());
    const iv = window.setInterval(() => setMin(read()), 10_000);
    return () => window.clearInterval(iv);
  }, [enabled]);
  // A faked clock advances in real time so the switch can be watched.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('time');
    if (!enabled || !q || !/^\d{1,2}:\d{2}$/.test(q)) return;
    const start = Date.now();
    const base = read();
    const iv = window.setInterval(() => setMin(base + Math.floor((Date.now() - start) / 60000 * (new URLSearchParams(window.location.search).get('speed') ? Number(new URLSearchParams(window.location.search).get('speed')) : 1))), 1000);
    return () => window.clearInterval(iv);
  }, [enabled]);
  return min % (24 * 60);
}

const BLOOM_MS = 2800;
const SWITCH_AT_MS = 1150;

export function StageThemeProvider({
  theme,
  cardStyle,
  auto = false,
  children,
}: {
  theme: StageThemeId;
  cardStyle: CardStyle;
  /** Follow THEME_SCHEDULE instead of `theme`. */
  auto?: boolean;
  children: React.ReactNode;
}) {
  const over = previewOverride();
  const minutes = useClockMinutes(auto && !over.theme);
  const wanted: StageThemeId = over.theme ?? (auto ? themeForMinutes(minutes) : theme);

  // The palette actually painted. On a change we play a dawn-light bloom, swap the palette while the
  // bloom covers the screen, then let it fade, so the new look never pops in.
  const [shown, setShown] = useState<StageThemeId>(wanted);
  const [bloom, setBloom] = useState<{ key: number; to: StageThemeId } | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    if (wanted === shown && !bloom) return;
    if (wanted === shown) return;
    if (bloom && bloom.to === wanted) return;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setShown(wanted);
      return;
    }
    setBloom({ key: Date.now(), to: wanted });
    timers.current.push(window.setTimeout(() => setShown(wanted), SWITCH_AT_MS));
    timers.current.push(window.setTimeout(() => setBloom(null), BLOOM_MS + 80));
  }, [wanted]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const palette = THEME_PALETTES[shown] ?? THEME_PALETTES['shu-gold'];
  const style: CardStyle = over.cardStyle ?? (cardStyle in CARD_STYLE_TOKENS ? cardStyle : 'editorial');
  const value = useMemo(() => ({ palette, cardStyle: style }), [palette, style]);

  // Phones tint the browser bar with the page colour.
  useEffect(() => {
    document.documentElement.style.setProperty('--on-bg', palette.onBg);
    document.documentElement.style.setProperty('--on-bg-soft', palette.onBgSoft);
    document.documentElement.style.setProperty('background', palette.bg[2]);
  }, [palette]);

  const next = bloom ? THEME_PALETTES[bloom.to] : null;
  return (
    <Ctx.Provider value={value}>
      <div className={palette.isLight ? 'theme-light' : undefined} style={{ display: 'contents' }}>
        {children}
      </div>
      {bloom && next && (
        <div key={bloom.key} className="fixed inset-0 z-[90] overflow-hidden pointer-events-none" aria-hidden="true">
          <div
            className="absolute rounded-full"
            style={{
              left: '50%',
              top: '38%',
              width: '260vmax',
              height: '260vmax',
              marginLeft: '-130vmax',
              marginTop: '-130vmax',
              background: `radial-gradient(circle, rgba(255,250,230,0.98) 0%, ${next.highlight} 14%, ${next.bg[0]} 34%, ${next.bg[0]}00 62%)`,
              willChange: 'transform, opacity',
              animation: `ny-bloom ${BLOOM_MS}ms cubic-bezier(0.45, 0, 0.25, 1) forwards`,
            }}
          />
          <div
            className="absolute rounded-full"
            style={{
              left: '50%',
              top: '38%',
              width: '120vmax',
              height: '120vmax',
              marginLeft: '-60vmax',
              marginTop: '-60vmax',
              border: `3px solid ${next.highlight}`,
              boxShadow: `0 0 40px 6px ${next.highlight}`,
              willChange: 'transform, opacity',
              animation: `ny-ring ${BLOOM_MS}ms cubic-bezier(0.3, 0.1, 0.2, 1) forwards`,
            }}
          />
        </div>
      )}
    </Ctx.Provider>
  );
}
