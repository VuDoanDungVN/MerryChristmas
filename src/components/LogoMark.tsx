import React from 'react';
import { Holly } from './ChristmasQr';

const SPARKLES = [
  { x: '-26%', y: '30%', s: 14, d: 0 },
  { x: '112%', y: '52%', s: 16, d: 0.6 },
  { x: '100%', y: '84%', s: 11, d: 1.1 },
  { x: '-20%', y: '70%', s: 10, d: 1.6 },
];

/** Size of the logo and where its block ends, so other top-centre items can sit right below it. */
export function logoMarkMetrics(vmin: number) {
  const logoW = Math.round(Math.min(190, Math.max(86, vmin * 0.22)));
  const logoH = Math.round(logoW * (212 / 300));
  const top = 22; // room for the Santa hat above the logo
  // `bottom` is where the visible logo ends (the box has 10px of air below it)
  return { logoW, logoH, boxW: logoW + 26, boxH: logoH + 20, top, bottom: top + 10 + logoH };
}

/**
 * Company logo, top centre of the main screen. No card behind it: the logo sits straight on the stage,
 * with a Santa hat, holly and twinkling stars. Dark themes get the white-lettered version.
 */
export function LogoMark({ vmin, light }: { vmin: number; light: boolean }) {
  const { logoW, logoH, boxW, boxH, top } = logoMarkMetrics(vmin);
  return (
    <div
      className="absolute z-20 pointer-events-none select-none"
      style={{ left: '50%', top, width: boxW, height: boxH, marginLeft: -boxW / 2 }}
    >
      <img
        src={light ? '/stage/occ.png' : '/stage/occ-light.png'}
        alt="OCC 株式会社オーシーシー"
        draggable={false}
        className="absolute"
        style={{
          left: 13,
          top: 10,
          width: logoW,
          height: logoH,
          objectFit: 'contain',
          // a tight halo around the letters (not a card) keeps them readable over busy stickers
          filter: light
            ? 'drop-shadow(0 0 1.5px rgba(255,255,255,0.7)) drop-shadow(0 0 4px rgba(255,255,255,0.45))'
            : 'drop-shadow(0 0 1.5px rgba(27,47,22,0.55)) drop-shadow(0 1px 4px rgba(0,0,0,0.25))',
        }}
      />
      <svg viewBox="0 0 60 50" className="absolute rp-hat" style={{ left: -4, top: -18, width: 46, height: 38 }} aria-hidden="true">
        <path d="M8 40 C10 18 24 6 46 8 C40 14 38 24 44 40Z" fill="#d62839" stroke="#8f1422" strokeWidth="1.5" />
        <path d="M18 24 C22 16 30 11 38 10" stroke="#ff8a96" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.7" />
        <rect x="3" y="36" width="46" height="11" rx="5.5" fill="#fff" stroke="#e4e4e4" strokeWidth="1" />
        <circle cx="47" cy="9" r="6" fill="#fff" stroke="#e4e4e4" strokeWidth="1" />
      </svg>
      <div className="absolute rp-holly" style={{ right: -8, top: -12 }}>
        <Holly size={34} />
      </div>
      {SPARKLES.map((s, i) => (
        <span
          key={i}
          className="absolute rp-spark"
          style={{ left: s.x, top: s.y, fontSize: s.s, animationDelay: `${s.d}s`, color: light ? '#c4912a' : '#ffe27a' }}
        >
          ✦
        </span>
      ))}
    </div>
  );
}
