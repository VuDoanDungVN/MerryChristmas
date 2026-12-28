import React from 'react';
import { FRAMES, frameHasDarkSurface, frameStyle, type FrameId } from '../lib/wishStyle';
import { CARD_STYLE_TOKENS, useStageTheme } from '../lib/stageTheme';
import { FrameFx, FRAME_FX, hasFrameFx } from './FrameFx';

/** The message card of a wish, with the frame the sender picked (corner emoji + styled border). */
export function FramedCard({
  frame = 'none',
  radius,
  className,
  style,
  cornerSize = 26,
  fx = false,
  fxDelay = 0,
  children,
}: {
  frame?: FrameId;
  radius: number;
  className?: string;
  style?: React.CSSProperties;
  cornerSize?: number;
  /** Animate the frame (border light, glow, sparkles). Used for the wish shown on the big screen. */
  fx?: boolean;
  /** Seconds to wait before the animation starts (e.g. while a gift box is still opening). */
  fxDelay?: number;
  children: React.ReactNode;
}) {
  const { palette, cardStyle } = useStageTheme();
  const corner = FRAMES.find((f) => f.id === frame)?.corner ?? '';
  const pos = -cornerSize * 0.45;
  const r = Math.round(radius * CARD_STYLE_TOKENS[cardStyle].radiusMul);
  const base = frameStyle(frame, r, {
    card: palette.card,
    cardBorder: palette.cardBorder,
    accent: palette.accent,
    highlight: palette.highlight,
    isLight: palette.isLight,
    cardStyle,
  });
  // A frame that paints its own dark surface keeps light text; the others follow the theme's card text colour.
  const color = frameHasDarkSurface(frame) ? '#ffffff' : palette.cardText;
  const animated = fx && hasFrameFx(frame);
  const cfg = animated ? FRAME_FX[frame] : undefined;
  return (
    <div
      className={`relative ${animated ? `fx-card ${cfg?.pulse ? 'fx-pulse' : ''}` : ''} ${className ?? ''}`}
      style={{
        ...base,
        color,
        ...(animated ? ({ '--fx-glow': cfg?.glow, '--fx-delay': `${fxDelay}s` } as React.CSSProperties) : {}),
        ...style,
      }}
    >
      {animated && <FrameFx frame={frame} radius={r} delay={fxDelay} />}
      {corner &&
        [
          { top: pos, left: pos },
          { top: pos, right: pos },
          { bottom: pos, left: pos },
          { bottom: pos, right: pos },
        ].map((p, i) => (
          <span
            key={i}
            className={`absolute pointer-events-none leading-none ${animated ? `fx-corner fx-corner-${cfg?.corner}` : ''}`}
            style={{
              ...p,
              fontSize: cornerSize,
              filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.4))',
              ...(animated ? ({ '--i': i } as React.CSSProperties) : {}),
            }}
          >
            {corner}
          </span>
        ))}
      {children}
    </div>
  );
}
