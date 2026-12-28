import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

/** Space (px) the decoration adds on each side of the white QR card. */
const FRAME = 7; // candy-cane border
const LIGHTS = 12; // string of lights around it
const PAD = 10; // white quiet zone around the code (keep >= 4 modules so it still scans)
export const QR_BANNER_H = 30;

/** Outer size of the decorated QR (without the banner), and how far the bow sticks out above it. */
export function christmasQrFootprint(qrSize: number, withLogo = false) {
  const w = qrSize + 2 * (PAD + FRAME + LIGHTS);
  const logo = qrLogoMetrics(w);
  // with the logo, the slot above the QR (where the bow used to be) holds the logo + its Santa hat
  const bow = withLogo ? logo.logoH + 24 : Math.round(qrSize * 0.17);
  return { w, h: w, bow, total: w + bow + QR_BANNER_H + 6 };
}

/** The logo image is 300x212 with transparent padding; only the 266x118 letter area is shown. */
export function qrLogoMetrics(frameW: number) {
  const logoW = Math.round(frameW * 0.82);
  const k = logoW / 266;
  return { logoW, logoH: Math.round(118 * k), k };
}

function Bow({ width }: { width: number }) {
  return (
    <svg viewBox="0 0 120 64" width={width} height={width * (64 / 120)} aria-hidden="true">
      <defs>
        <linearGradient id="xq-bow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff6b78" />
          <stop offset="1" stopColor="#b81c2c" />
        </linearGradient>
      </defs>
      <path d="M52 40 L34 62 L48 58 L56 46Z" fill="#b81c2c" />
      <path d="M68 40 L86 62 L72 58 L64 46Z" fill="#b81c2c" />
      <path d="M60 32 C42 2 4 6 6 32 C4 56 42 58 60 32Z" fill="url(#xq-bow)" stroke="#8f1422" strokeWidth="1.5" />
      <path d="M60 32 C78 2 116 6 114 32 C116 56 78 58 60 32Z" fill="url(#xq-bow)" stroke="#8f1422" strokeWidth="1.5" />
      <path d="M18 26 C24 14 38 14 48 24" stroke="#ffb3ba" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
      <path d="M102 26 C96 14 82 14 72 24" stroke="#ffb3ba" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
      <circle cx="60" cy="33" r="10" fill="#d62839" stroke="#8f1422" strokeWidth="1.5" />
      <circle cx="57" cy="30" r="3.2" fill="#ff9aa4" opacity="0.8" />
    </svg>
  );
}

/** A little plum / sakura blossom ornament (was the holly sprig). */
export function Holly({ size, flip }: { size: number; flip?: boolean }) {
  return (
    <img
      src="/stickers/sakura.svg"
      alt=""
      aria-hidden="true"
      draggable={false}
      width={size}
      height={size}
      style={{ width: size, height: size, transform: flip ? 'scaleX(-1)' : undefined, objectFit: 'contain' }}
    />
  );
}

/** The QR code that guests scan, dressed for the new year. The code itself stays on a plain white card. */
export function ChristmasQr({
  value,
  size,
  caption,
  logo = false,
  light = false,
}: {
  value: string;
  size: number;
  caption: string;
  /** Put the company logo where the bow sits. `light` = light theme (black lettering). */
  logo?: boolean;
  light?: boolean;
}) {
  const { w, bow } = christmasQrFootprint(size, logo);
  const lg = qrLogoMetrics(w);
  const bowW = Math.round(size * 0.62);
  return (
    <div className="flex flex-col items-center" style={{ width: w }}>
      <div className="relative" style={{ width: w, height: w, marginTop: bow }}>
        {/* string of lights */}
        <div className="xq-lights" style={{ inset: 2, borderWidth: 6, borderRadius: 30 }} />
        <div className="xq-glow" style={{ inset: LIGHTS - 3, borderRadius: 24 }} />
        {/* candy-cane frame around the white QR card */}
        <div
          className="absolute"
          style={{
            inset: LIGHTS,
            border: `${FRAME}px solid transparent`,
            borderRadius: 22,
            background:
              'linear-gradient(#fff, #fff) padding-box, repeating-linear-gradient(45deg, #e5493b 0 10px, #fff 10px 20px) border-box',
            padding: PAD,
            boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
          }}
        >
          <QRCodeSVG value={value} size={size} level="M" bgColor="#FFFFFF" fgColor="#111827" />
        </div>
        {/* bow on top */}
        {logo ? (
          <div className="absolute pointer-events-none select-none" style={{ left: '50%', top: -lg.logoH - 6, width: lg.logoW, height: lg.logoH, marginLeft: -lg.logoW / 2 }}>
            <div className="relative overflow-hidden" style={{ width: lg.logoW, height: lg.logoH }}>
              <img
                src={light ? '/stage/occ.png' : '/stage/occ-light.png'}
                alt="OCC 株式会社オーシーシー"
                draggable={false}
                className="absolute max-w-none"
                style={{
                  width: 300 * lg.k,
                  height: 212 * lg.k,
                  left: -19 * lg.k,
                  top: -48 * lg.k,
                  filter: light
                    ? 'drop-shadow(0 0 1.5px rgba(255,255,255,0.7)) drop-shadow(0 0 4px rgba(255,255,255,0.45))'
                    : 'drop-shadow(0 0 1.5px rgba(27,47,22,0.55)) drop-shadow(0 1px 4px rgba(0,0,0,0.25))',
                }}
              />
            </div>
            <img src="/stickers/kadomatsu.svg" alt="" aria-hidden="true" draggable={false} className="absolute rp-hat" style={{ left: -12, top: -22, width: 36, height: 36, objectFit: 'contain' }} />
            <div className="absolute rp-holly" style={{ right: -8, top: -16 }}>
              <Holly size={30} />
            </div>
            {[{ x: '-6%', y: '25%', s: 13, d: 0 }, { x: '100%', y: '55%', s: 14, d: 0.6 }, { x: '45%', y: '-30%', s: 10, d: 1.2 }].map((sp, i) => (
              <span key={i} className="absolute rp-spark" style={{ left: sp.x, top: sp.y, fontSize: sp.s, animationDelay: `${sp.d}s`, color: light ? '#c4912a' : '#ffe27a' }}>✦</span>
            ))}
          </div>
        ) : (
          <div className="xq-bow absolute" style={{ left: '50%', top: -bow - 2, marginLeft: -bowW / 2 }}>
            <Bow width={bowW} />
          </div>
        )}
        {/* holly in the bottom corners */}
        <div className="absolute xq-holly" style={{ left: 0, bottom: 1 }}>
          <Holly size={Math.round(size * 0.3)} />
        </div>
        <div className="absolute xq-holly" style={{ right: 0, bottom: 1 }}>
          <Holly size={Math.round(size * 0.3)} flip />
        </div>
        <span className="absolute xq-flake" style={{ left: -4, top: 2, fontSize: 16 }}>🌸</span>
        <span className="absolute xq-flake" style={{ right: -4, top: 2, fontSize: 16, animationDelay: '0.9s' }}>🌸</span>
      </div>
      {/* ribbon banner */}
      <div
        className="xq-banner font-bold text-white text-center whitespace-nowrap"
        style={{ marginTop: 6, height: QR_BANNER_H, lineHeight: `${QR_BANNER_H}px`, padding: '0 22px', fontSize: 12, color: '#fff' }}
      >
        <span style={{ color: '#ffe27a' }}>✦</span> {caption} <span style={{ color: '#ffe27a' }}>✦</span>
      </div>
    </div>
  );
}
