import React from 'react';
import { FRAMES, frameHasDarkSurface, frameStyle, type FrameId } from '../lib/wishStyle';
import { CARD_STYLE_TOKENS, useStageTheme } from '../lib/stageTheme';

/** The message card of a wish, with the frame the sender picked (corner emoji + styled border). */
export function FramedCard({
  frame = 'none',
  radius,
  className,
  style,
  cornerSize = 26,
  children,
}: {
  frame?: FrameId;
  radius: number;
  className?: string;
  style?: React.CSSProperties;
  cornerSize?: number;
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
  return (
    <div className={`relative ${className ?? ''}`} style={{ ...base, color, ...style }}>
      {corner &&
        [
          { top: pos, left: pos },
          { top: pos, right: pos },
          { bottom: pos, left: pos },
          { bottom: pos, right: pos },
        ].map((p, i) => (
          <span
            key={i}
            className="absolute pointer-events-none leading-none"
            style={{ ...p, fontSize: cornerSize, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.4))' }}
          >
            {corner}
          </span>
        ))}
      {children}
    </div>
  );
}
