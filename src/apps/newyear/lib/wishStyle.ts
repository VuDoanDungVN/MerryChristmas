import type React from 'react';

export type Entrance = 'zoom' | 'drop' | 'fireworks';
export type FrameId =
  | 'none'
  | 'ema'
  | 'mizuhiki'
  | 'kikko'
  | 'asanoha'
  | 'sakura'
  | 'gold'
  | 'shimenawa'
  | 'seigaiha'
  | 'sunrise'
  | 'ume';

export const ENTRANCES: Array<{ id: Entrance; label: string; emoji: string }> = [
  { id: 'zoom', label: 'ズーム', emoji: '🔍' },
  { id: 'drop', label: '空から', emoji: '☁️' },
  { id: 'fireworks', label: '花火', emoji: '🎆' },
];

/** Every frame id (including the frameless 'none', kept for wishes sent without a frame). */
export const ALL_FRAMES: Array<{ id: FrameId; label: string; corner: string }> = [
  { id: 'none', label: 'なし', corner: '' },
  { id: 'ema', label: '絵馬', corner: '🎍' },
  { id: 'mizuhiki', label: '水引', corner: '🎀' },
  { id: 'kikko', label: '亀甲', corner: '🐢' },
  { id: 'asanoha', label: '麻の葉', corner: '✴️' },
  { id: 'sakura', label: '桜', corner: '🌸' },
  { id: 'gold', label: '金箔', corner: '✨' },
  { id: 'shimenawa', label: 'しめ縄', corner: '🏮' },
  { id: 'seigaiha', label: '青海波', corner: '🌊' },
  { id: 'sunrise', label: '初日の出', corner: '🌅' },
  { id: 'ume', label: '梅', corner: '🌺' },
];
/** Frames guests can pick (絵馬 first and the default). */
export const FRAMES = ALL_FRAMES.filter((f) => f.id !== 'none');

import type { FortuneId, WishKind } from '../types/christmas';

export const isEntrance = (v: unknown): v is Entrance => v === 'zoom' || v === 'drop' || v === 'fireworks';
export const isFrame = (v: unknown): v is FrameId => typeof v === 'string' && ALL_FRAMES.some((f) => f.id === v);

const CARD_BG = '#4a141b';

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
const DARK_FRAMES: FrameId[] = ['gold', 'seigaiha', 'sunrise'];
/** Frames with a light paper / wood surface: dark text on every theme. */
const LIGHT_FRAME_TEXT: Partial<Record<FrameId, string>> = { ema: '#3b2410', sakura: '#5a2a3a', ume: '#5a1a30' };
export const frameHasDarkSurface = (frame: FrameId) => DARK_FRAMES.includes(frame);
/** Fixed text colour of a frame's own surface, or null when the card follows the theme. */
export const frameTextColor = (frame: FrameId): string | null =>
  DARK_FRAMES.includes(frame) ? '#ffffff' : (LIGHT_FRAME_TEXT[frame] ?? null);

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
    case 'ema':
      return {
        border: '10px solid #7a4a22',
        borderRadius: radius,
        background: 'linear-gradient(165deg, #e2b47a, #c9955a 55%, #b9824a)',
        boxShadow: 'inset 0 0 0 2px rgba(255,236,200,0.55), inset 0 0 26px rgba(110,66,26,0.35), 0 6px 18px rgba(0,0,0,0.35)',
      };
    case 'mizuhiki':
      return {
        border: '10px solid transparent',
        borderRadius: radius,
        background: `linear-gradient(${CARD}, ${CARD}) padding-box, repeating-linear-gradient(45deg, #d7263d 0 12px, #fff 12px 24px) border-box`,
      };
    case 'kikko':
      return {
        border: '8px solid transparent',
        borderRadius: radius,
        background: `linear-gradient(${CARD}, ${CARD}) padding-box, repeating-linear-gradient(60deg, #f5c26b 0 6px, #b8860b 6px 12px, #fff3b0 12px 14px) border-box`,
        boxShadow: '0 0 20px rgba(245,194,107,0.5)',
      };
    case 'asanoha':
      return {
        border: '8px solid transparent',
        borderRadius: radius,
        background: `linear-gradient(${CARD}, ${CARD}) padding-box, repeating-linear-gradient(45deg, #c8302b 0 7px, #f5c26b 7px 9px, #c8302b 9px 16px, #fff 16px 17px) border-box`,
      };
    case 'sakura':
      return {
        border: '6px solid #f6a5c0',
        borderRadius: radius,
        background: 'linear-gradient(160deg, #fff6f9, #ffe3ec)',
        boxShadow: '0 0 20px rgba(246,165,192,0.6), inset 0 0 18px rgba(246,165,192,0.35)',
      };
    case 'gold':
      return {
        border: '8px double #ffd24a',
        borderRadius: radius,
        background: 'linear-gradient(160deg, #5a1820, #3a0d12)',
        boxShadow: '0 0 22px rgba(255,210,74,0.45), inset 0 0 26px rgba(255,210,74,0.22)',
      };
    case 'shimenawa':
      return {
        border: '10px solid transparent',
        borderRadius: radius,
        background: `linear-gradient(${CARD}, ${CARD}) padding-box, repeating-linear-gradient(60deg, #f3e2b3 0 9px, #c7a35a 9px 18px) border-box`,
        boxShadow: '0 0 14px rgba(243,226,179,0.4)',
      };
    case 'seigaiha':
      return {
        border: '8px solid transparent',
        borderRadius: radius,
        background: 'linear-gradient(160deg, #1f3a6e, #14264a) padding-box, repeating-radial-gradient(circle at 50% 100%, #fff 0 4px, #5b8bd0 4px 9px, #2b4c7e 9px 14px) border-box',
        boxShadow: '0 0 20px rgba(120,170,255,0.45)',
      };
    case 'sunrise':
      return {
        border: '7px solid transparent',
        borderRadius: radius,
        background: 'linear-gradient(180deg, #2b4c7e 0%, #b0508a 45%, #e86a4f 75%, #f6b93b 100%) padding-box, linear-gradient(135deg, #fff3b0, #f6b93b, #ff7a59) border-box',
        boxShadow: '0 0 24px rgba(246,185,59,0.55)',
      };
    case 'ume':
      return {
        border: '6px solid #e75480',
        borderRadius: radius,
        background: 'linear-gradient(160deg, #fffafb, #ffe9ef)',
        boxShadow: '0 0 18px rgba(231,84,128,0.45), inset 0 0 16px rgba(231,84,128,0.18)',
      };
    default:
      return { border: '3px solid #fff', borderRadius: radius, background: CARD };
  }
}

/** How a frame is painted on the canvas keepsake picture (fill + stroke). */
export const FRAME_KEEPSAKE: Partial<
  Record<FrameId, { fill: string; stroke: string; width: number; dash?: [number, number]; glow?: string; text?: string }>
> = {
  ema: { fill: '#d9a96b', stroke: '#7a4a22', width: 18, glow: 'rgba(120,70,30,0.5)', text: '#3b2410' },
  mizuhiki: { fill: '#4a141b', stroke: '#d7263d', width: 18, dash: [30, 30], glow: 'rgba(215,38,61,0.6)' },
  kikko: { fill: '#4a141b', stroke: '#f5c26b', width: 14, dash: [20, 8], glow: 'rgba(245,194,107,0.8)' },
  asanoha: { fill: '#4a141b', stroke: '#c8302b', width: 16, dash: [10, 6], glow: 'rgba(245,194,107,0.6)' },
  sakura: { fill: '#ffeef3', stroke: '#f6a5c0', width: 12, glow: 'rgba(246,165,192,0.8)', text: '#5a2a3a' },
  gold: { fill: '#4a141b', stroke: '#ffd24a', width: 14, glow: 'rgba(255,210,74,0.8)' },
  shimenawa: { fill: '#4a141b', stroke: '#e8d29a', width: 20, dash: [26, 8], glow: 'rgba(232,210,154,0.6)' },
  seigaiha: { fill: '#1b3263', stroke: '#8fb6ee', width: 14, dash: [16, 8], glow: 'rgba(120,170,255,0.7)' },
  sunrise: { fill: '#b0508a', stroke: '#f6b93b', width: 14, glow: 'rgba(246,185,59,0.85)' },
  ume: { fill: '#fff0f4', stroke: '#e75480', width: 12, glow: 'rgba(231,84,128,0.6)', text: '#5a1a30' },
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

/** おみくじ: the draw behind the ランダム button. Each result has its own pool of stickers and its own entrance. */
export interface FortuneInfo {
  id: FortuneId;
  label: string;
  reading: string;
  weight: number;
  color: string;
  message: string;
  entrance: Entrance;
  stickers: string[];
}
export const FORTUNES: Record<FortuneId, FortuneInfo> = {
  daikichi: {
    id: 'daikichi', label: '大吉', reading: 'だいきち', weight: 12, color: '#ffd24a', entrance: 'fireworks',
    message: '最高の一年になる予感！願いはきっと叶うよ。',
    stickers: ['hatsuhinode', 'fuji', 'takarabune', 'tsuru', 'koi', 'daruma'],
  },
  chukichi: {
    id: 'chukichi', label: '中吉', reading: 'ちゅうきち', weight: 26, color: '#ff9e7a', entrance: 'drop',
    message: 'コツコツ続けたことが、実を結ぶ年になりそう。',
    stickers: ['hitsuji', 'tai', 'maneki', 'kagami-mochi', 'sensu', 'hamaya', 'suzu'],
  },
  kichi: {
    id: 'kichi', label: '吉', reading: 'きち', weight: 38, color: '#ff7aa2', entrance: 'zoom',
    message: '穏やかな追い風。笑顔が幸運を呼んでくれるよ。',
    stickers: ['kadomatsu', 'ema', 'osechi', 'ozoni', 'mizuhiki', 'otoshidama', 'hanabi'],
  },
  shokichi: {
    id: 'shokichi', label: '小吉', reading: 'しょうきち', weight: 24, color: '#9ad0ff', entrance: 'zoom',
    message: '小さな幸せを大切に。一歩ずつ、前へ進もう。',
    stickers: ['sakura', 'ume', 'tako', 'koma', 'hagoita', 'torii', 'hitsuji'],
  },
};
export const FORTUNE_IDS = Object.keys(FORTUNES) as FortuneId[];
export const isFortune = (v: unknown): v is FortuneId => typeof v === 'string' && v in FORTUNES;
export function drawFortune(): FortuneId {
  const total = FORTUNE_IDS.reduce((n, id) => n + FORTUNES[id].weight, 0);
  let r = Math.random() * total;
  for (const id of FORTUNE_IDS) {
    r -= FORTUNES[id].weight;
    if (r < 0) return id;
  }
  return 'kichi';
}

/** The three kinds of card. */
export const WISH_KINDS: Array<{ id: WishKind; label: string; emoji: string; hint: string }> = [
  { id: 'wish', label: '願い事', emoji: '🎍', hint: '2027年の願い事を絵馬に書こう' },
  { id: 'thanks', label: 'ありがとう', emoji: '🙏', hint: '今年お世話になった人へ感謝を伝えよう' },
  { id: 'otoshidama', label: 'お年玉', emoji: '🧧', hint: '言葉のお年玉(ポチ袋)を贈ろう' },
];

/** 一年の抱負: one kanji for the year. */
export const KANJI_CHOICES = ['挑', '笑', '進', '感', '結', '輝', '楽', '健', '学', '福', '飛', '実', '創', '和', '愛', '誠'];
export const firstKanji = (v: string): string => Array.from(v.trim())[0] ?? '';
