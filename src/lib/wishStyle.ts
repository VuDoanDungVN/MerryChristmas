import type React from 'react';

export type Entrance = 'zoom' | 'drop' | 'fireworks';
export type FrameId =
  | 'none'
  | 'candy'
  | 'snow'
  | 'star'
  | 'holly'
  | 'gold'
  | 'lights'
  | 'ribbon'
  | 'wreath'
  | 'ginger'
  | 'bell'
  | 'aurora';

export const ENTRANCES: Array<{ id: Entrance; label: string; emoji: string }> = [
  { id: 'zoom', label: 'ズーム', emoji: '🔍' },
  { id: 'drop', label: '空から', emoji: '☁️' },
  { id: 'fireworks', label: '花火', emoji: '🎆' },
];

/** Every frame id (including the legacy frameless 'none', kept for wishes sent before it was removed). */
export const ALL_FRAMES: Array<{ id: FrameId; label: string; corner: string }> = [
  { id: 'none', label: 'なし', corner: '' },
  { id: 'snow', label: '雪', corner: '❄️' },
  { id: 'candy', label: 'キャンディ', corner: '🍭' },
  { id: 'star', label: '星', corner: '⭐' },
  { id: 'holly', label: 'ヒイラギ', corner: '🌿' },
  { id: 'gold', label: 'ゴールド', corner: '✨' },
  { id: 'lights', label: 'イルミ', corner: '💡' },
  { id: 'ribbon', label: 'リボン', corner: '🎀' },
  { id: 'wreath', label: 'リース', corner: '🎄' },
  { id: 'ginger', label: 'クッキー', corner: '🍪' },
  { id: 'bell', label: 'ベル', corner: '🔔' },
  { id: 'aurora', label: 'オーロラ', corner: '🌙' },
];
/** Frames guests can pick (no frameless option; 雪 first and the default). */
export const FRAMES = ALL_FRAMES.filter((f) => f.id !== 'none');

export const isEntrance = (v: unknown): v is Entrance => v === 'zoom' || v === 'drop' || v === 'fireworks';
export const isFrame = (v: unknown): v is FrameId => typeof v === 'string' && ALL_FRAMES.some((f) => f.id === v);

const CARD_BG = '#26421f';

/** Colours / card style handed down from the active カラーテーマ and メッセージカードのスタイル. */
export interface CardTheme {
  card: string;
  cardBorder: string;
  accent: string;
  highlight: string;
  isLight: boolean;
  cardStyle: 'editorial' | 'glass' | 'ornament';
}

/** Frames whose own artwork fixes a dark background, so their text stays light on every theme. */
const DARK_FRAMES: FrameId[] = ['snow', 'gold', 'wreath', 'ginger', 'aurora'];
export const frameHasDarkSurface = (frame: FrameId) => DARK_FRAMES.includes(frame);

/** The frameless card: its look depends on the chosen メッセージカードのスタイル. */
function plainCardStyle(radius: number, t: CardTheme): React.CSSProperties {
  switch (t.cardStyle) {
    case 'glass':
      return {
        border: `1px solid ${t.isLight ? 'rgba(26,38,31,0.18)' : 'rgba(255,255,255,0.38)'}`,
        borderRadius: radius,
        background: `color-mix(in srgb, ${t.card} 62%, transparent)`,
        backdropFilter: 'blur(14px) saturate(1.4)',
        WebkitBackdropFilter: 'blur(14px) saturate(1.4)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.25)',
      };
    case 'ornament':
      return {
        border: `4px solid ${t.accent}`,
        borderRadius: radius,
        background: t.card,
        boxShadow: `0 0 0 4px ${t.card}, 0 0 0 7px ${t.highlight}, 0 10px 28px rgba(0,0,0,0.35)`,
      };
    default:
      // editorial: flat, quiet, thin rule
      return {
        border: `1.5px solid ${t.cardBorder}`,
        borderRadius: radius,
        background: t.card,
      };
  }
}

/** Border / background of the message card for a frame style. */
export function frameStyle(frame: FrameId, radius: number, theme?: CardTheme): React.CSSProperties {
  const CARD = theme?.card ?? CARD_BG;
  if (theme && frame === 'none') return plainCardStyle(radius, theme);
  switch (frame) {
    case 'candy':
      return {
        border: '10px solid transparent',
        borderRadius: radius,
        background: `linear-gradient(${CARD}, ${CARD}) padding-box, repeating-linear-gradient(45deg, #e5493b 0 12px, #fff 12px 24px) border-box`,
      };
    case 'snow':
      return {
        border: '4px dashed #cfeeff',
        borderRadius: radius,
        background: 'linear-gradient(160deg, #2c5a73, #26421f)',
        boxShadow: '0 0 22px rgba(190,230,255,0.45)',
      };
    case 'star':
      return {
        border: '4px solid #ffd24a',
        borderRadius: radius,
        background: CARD,
        boxShadow: '0 0 24px rgba(255,210,74,0.55), inset 0 0 18px rgba(255,210,74,0.18)',
      };
    case 'holly':
      return {
        border: '10px solid transparent',
        borderRadius: radius,
        background: `linear-gradient(${CARD}, ${CARD}) padding-box, repeating-linear-gradient(90deg, #2f9e4f 0 20px, #c62d3a 20px 28px, #2f9e4f 28px 48px) border-box`,
      };
    case 'gold':
      return {
        border: '8px double #ffd24a',
        borderRadius: radius,
        background: 'linear-gradient(160deg, #2f4a22, #1d3217)',
        boxShadow: '0 0 20px rgba(255,210,74,0.4), inset 0 0 26px rgba(255,210,74,0.22)',
      };
    case 'lights':
      return {
        border: '8px dotted #ffe27a',
        borderRadius: radius,
        background: CARD,
        boxShadow: '0 0 20px rgba(255,226,122,0.6), inset 0 0 14px rgba(255,226,122,0.18)',
      };
    case 'ribbon':
      return {
        border: '10px solid #d62839',
        borderRadius: radius,
        background: CARD,
        boxShadow: 'inset 0 0 0 3px rgba(255,255,255,0.85), 0 0 16px rgba(214,40,57,0.45)',
      };
    case 'wreath':
      return {
        border: '12px ridge #3aa356',
        borderRadius: radius,
        background: '#1f3a1a',
        boxShadow: '0 0 18px rgba(58,163,86,0.45)',
      };
    case 'ginger':
      return {
        border: '8px dashed #e0a063',
        borderRadius: radius,
        background: 'linear-gradient(160deg, #5a3a22, #3f2716)',
        boxShadow: '0 0 16px rgba(224,160,99,0.35)',
      };
    case 'bell':
      return {
        border: '8px solid transparent',
        borderRadius: radius,
        background: `linear-gradient(${CARD}, ${CARD}) padding-box, linear-gradient(135deg, #fff3b0, #d8a31a 45%, #fff3b0 70%, #b8860b) border-box`,
        boxShadow: '0 0 18px rgba(216,163,26,0.5)',
      };
    case 'aurora':
      return {
        border: '7px solid transparent',
        borderRadius: radius,
        background: `linear-gradient(160deg, #1c2b4a, #26421f) padding-box, linear-gradient(135deg, #6ee7f9, #a78bfa, #f472b6) border-box`,
        boxShadow: '0 0 24px rgba(167,139,250,0.5)',
      };
    default:
      return { border: '3px solid #fff', borderRadius: radius, background: CARD };
  }
}

/** How a frame is painted on the canvas keepsake picture (fill + stroke). */
export const FRAME_KEEPSAKE: Partial<
  Record<FrameId, { fill: string; stroke: string; width: number; dash?: [number, number]; glow?: string }>
> = {
  holly: { fill: '#26421f', stroke: '#2f9e4f', width: 18, dash: [34, 12], glow: 'rgba(198,45,58,0.7)' },
  gold: { fill: '#243d1b', stroke: '#ffd24a', width: 14, glow: 'rgba(255,210,74,0.8)' },
  lights: { fill: '#26421f', stroke: '#ffe27a', width: 14, dash: [2, 22], glow: 'rgba(255,226,122,0.9)' },
  ribbon: { fill: '#26421f', stroke: '#d62839', width: 20, glow: 'rgba(214,40,57,0.7)' },
  wreath: { fill: '#1f3a1a', stroke: '#3aa356', width: 24 },
  ginger: { fill: '#4a2e1b', stroke: '#e0a063', width: 14, dash: [28, 18] },
  bell: { fill: '#26421f', stroke: '#e8b92c', width: 14, glow: 'rgba(216,163,26,0.8)' },
  aurora: { fill: '#22364a', stroke: '#a78bfa', width: 14, glow: 'rgba(167,139,250,0.9)' },
};

/** Message text as typed: line breaks are kept (\r\n -> \n), more than one blank line in a row is squeezed, ends are trimmed. */
export function normalizeMessage(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t\u3000]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Keeps the sender's line breaks when a message is shown. */
export const MESSAGE_WHITESPACE: React.CSSProperties = { whiteSpace: 'pre-wrap' };
