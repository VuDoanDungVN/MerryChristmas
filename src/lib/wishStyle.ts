import type React from 'react';

export type Entrance = 'zoom' | 'drop' | 'fireworks';
export type FrameId = 'none' | 'candy' | 'snow' | 'star';

export const ENTRANCES: Array<{ id: Entrance; label: string; emoji: string }> = [
  { id: 'zoom', label: 'ズーム', emoji: '🔍' },
  { id: 'drop', label: '空から', emoji: '☁️' },
  { id: 'fireworks', label: '花火', emoji: '🎆' },
];

export const FRAMES: Array<{ id: FrameId; label: string; corner: string }> = [
  { id: 'none', label: 'なし', corner: '' },
  { id: 'candy', label: 'キャンディ', corner: '🍭' },
  { id: 'snow', label: '雪', corner: '❄️' },
  { id: 'star', label: '星', corner: '⭐' },
];

export const isEntrance = (v: unknown): v is Entrance => v === 'zoom' || v === 'drop' || v === 'fireworks';
export const isFrame = (v: unknown): v is FrameId => v === 'none' || v === 'candy' || v === 'snow' || v === 'star';

const CARD_BG = '#26421f';

/** Border / background of the message card for a frame style. */
export function frameStyle(frame: FrameId, radius: number): React.CSSProperties {
  switch (frame) {
    case 'candy':
      return {
        border: '10px solid transparent',
        borderRadius: radius,
        background: `linear-gradient(${CARD_BG}, ${CARD_BG}) padding-box, repeating-linear-gradient(45deg, #e5493b 0 12px, #fff 12px 24px) border-box`,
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
        background: CARD_BG,
        boxShadow: '0 0 24px rgba(255,210,74,0.55), inset 0 0 18px rgba(255,210,74,0.18)',
      };
    default:
      return { border: '3px solid #fff', borderRadius: radius, background: CARD_BG };
  }
}
