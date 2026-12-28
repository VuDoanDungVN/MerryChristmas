import React, { createContext, useContext, useEffect, useMemo } from 'react';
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
  'midnight-pine': {
    id: 'midnight-pine',
    isLight: false,
    bg: ['#4a6e3e', '#406036', '#36552e'],
    card: '#26421f',
    cardText: '#ffffff',
    cardBorder: '#ffffff',
    accent: '#F5C26B',
    accentText: '#26421f',
    highlight: '#ffd24a',
    onBg: '#ffffff',
    onBgSoft: 'rgba(255,255,255,0.82)',
    panelBg: 'linear-gradient(180deg, rgba(16,34,12,0.8), rgba(16,34,12,0.62))',
    panelBorder: 'rgba(255,226,122,0.4)',
    panelHead: 'rgba(255,210,74,0.18)',
    scrim: '30,52,24',
  },
  'crimson-velvet': {
    id: 'crimson-velvet',
    isLight: false,
    bg: ['#a33a45', '#8a2a35', '#6e1f2a'],
    card: '#4a141b',
    cardText: '#fff7ee',
    cardBorder: '#f3d9a4',
    accent: '#E9C46A',
    accentText: '#3a0d12',
    highlight: '#ffd98a',
    onBg: '#fff7ee',
    onBgSoft: 'rgba(255,247,238,0.82)',
    panelBg: 'linear-gradient(180deg, rgba(52,12,19,0.82), rgba(52,12,19,0.64))',
    panelBorder: 'rgba(233,196,106,0.45)',
    panelHead: 'rgba(233,196,106,0.2)',
    scrim: '52,10,18',
  },
  'winter-frost': {
    id: 'winter-frost',
    isLight: false,
    bg: ['#5b8bbd', '#4a76a6', '#3b6190'],
    card: '#1f3a57',
    cardText: '#f4f8fc',
    cardBorder: '#dcecff',
    accent: '#BFE0FF',
    accentText: '#0f2742',
    highlight: '#cfeeff',
    onBg: '#f4f8fc',
    onBgSoft: 'rgba(244,248,252,0.84)',
    panelBg: 'linear-gradient(180deg, rgba(14,32,56,0.82), rgba(14,32,56,0.64))',
    panelBorder: 'rgba(191,224,255,0.45)',
    panelHead: 'rgba(191,224,255,0.18)',
    scrim: '10,26,48',
  },
  'candlelight-ivory': {
    id: 'candlelight-ivory',
    isLight: true,
    bg: ['#fffdf7', '#f6f0e4', '#e9e0cb'],
    card: '#fffdf9',
    cardText: '#1A261F',
    cardBorder: '#991B1B',
    accent: '#991B1B',
    accentText: '#ffffff',
    highlight: '#991B1B',
    onBg: '#1A261F',
    onBgSoft: 'rgba(26,38,31,0.72)',
    panelBg: 'linear-gradient(180deg, rgba(255,253,249,0.94), rgba(250,245,234,0.9))',
    panelBorder: 'rgba(153,27,27,0.35)',
    panelHead: 'rgba(153,27,27,0.1)',
    scrim: '255,250,238',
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

const Ctx = createContext<ThemeCtx>({ palette: THEME_PALETTES['midnight-pine'], cardStyle: 'editorial' });

export const useStageTheme = () => useContext(Ctx);

/** `?theme=crimson-velvet` / `?cardStyle=glass` in the URL preview a look without saving it. */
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

export function StageThemeProvider({
  theme,
  cardStyle,
  children,
}: {
  theme: StageThemeId;
  cardStyle: CardStyle;
  children: React.ReactNode;
}) {
  const over = previewOverride();
  const palette = THEME_PALETTES[over.theme ?? theme] ?? THEME_PALETTES['midnight-pine'];
  const style: CardStyle = over.cardStyle ?? (cardStyle in CARD_STYLE_TOKENS ? cardStyle : 'editorial');
  const value = useMemo(() => ({ palette, cardStyle: style }), [palette, style]);

  // Phones tint the browser bar with the page colour.
  useEffect(() => {
    document.documentElement.style.setProperty('--on-bg', palette.onBg);
    document.documentElement.style.setProperty('--on-bg-soft', palette.onBgSoft);
    document.documentElement.style.setProperty('background', palette.bg[2]);
  }, [palette]);

  return (
    <Ctx.Provider value={value}>
      <div className={palette.isLight ? 'theme-light' : undefined} style={{ display: 'contents' }}>
        {children}
      </div>
    </Ctx.Provider>
  );
}
