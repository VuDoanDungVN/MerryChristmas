import React from 'react';
import { FRAMES, frameStyle, type FrameId } from '../lib/wishStyle';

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
  const corner = FRAMES.find((f) => f.id === frame)?.corner ?? '';
  const pos = -cornerSize * 0.45;
  return (
    <div className={`relative ${className ?? ''}`} style={{ ...frameStyle(frame, radius), ...style }}>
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
