import React, { useMemo } from 'react';
import { motion } from 'motion/react';

/** Seconds before the gift has popped open and the wish card may appear. */
export const GIFT_REVEAL_S = 1.4;

const COLORS = ['#ff4d5e', '#ffd54a', '#5ee0a0', '#5cc8ff', '#ff9ad5', '#ffffff', '#ffb347'];

// Fixed positions (fractions of the box size) so renders are deterministic.
const TWINKLES = [
  { x: -0.05, y: 0.35, s: 0.09, d: 0 },
  { x: 1.05, y: 0.3, s: 0.1, d: 0.12 },
  { x: 0.1, y: 0.05, s: 0.07, d: 0.25 },
  { x: 0.92, y: 0.08, s: 0.08, d: 0.07 },
  { x: -0.12, y: 0.75, s: 0.07, d: 0.3 },
  { x: 1.12, y: 0.72, s: 0.08, d: 0.18 },
  { x: 0.5, y: -0.08, s: 0.09, d: 0.2 },
];
const GLITTER = Array.from({ length: 16 }, (_, i) => ({
  x: 0.1 + (((i * 37) % 17) / 17) * 0.8,
  s: 0.03 + ((i * 5) % 4) * 0.012,
  up: 0.9 + ((i * 29) % 11) * 0.12,
  d: ((i * 13) % 6) * 0.05,
}));

/**
 * A gift box that pops in with a springy zoom, shakes, then the lid flies off and
 * confetti / ribbons / sparkles burst out. Everything is positioned around its own centre.
 */
export function GiftBurst({ size }: { size: number }) {
  const S = size;
  const pieces = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => {
        const a = (i / 40) * Math.PI * 2 + ((i * 37) % 11) * 0.05;
        const dist = S * (0.55 + (((i * 53) % 17) / 17) * 0.9);
        return {
          dx: Math.cos(a) * dist,
          dy: Math.sin(a) * dist * 0.9 - S * 0.25,
          rot: ((i * 71) % 720) - 360,
          color: COLORS[i % COLORS.length],
          w: S * (0.035 + ((i * 7) % 5) * 0.012),
          h: S * (0.05 + ((i * 11) % 4) * 0.025),
          round: i % 4 === 0,
          star: i % 9 === 0,
          dur: 0.9 + ((i * 13) % 7) * 0.08,
        };
      }),
    [S],
  );

  const bodyH = S * 0.54;
  const lidH = S * 0.24;
  const ribbon = '#ffd54a';
  const D = GIFT_REVEAL_S; // moment of the burst

  return (
    <div className="absolute pointer-events-none" style={{ width: S, height: S, left: '50%', top: 0, marginLeft: -S / 2 }}>
      {/* warm glow behind the box: flickers like fairy lights, then charges up while it shakes */}
      <motion.div
        className="absolute rounded-full"
        style={{
          inset: -S * 0.35,
          background: 'radial-gradient(circle, rgba(255,214,110,0.75) 0%, rgba(255,190,80,0.3) 45%, rgba(255,190,80,0) 70%)',
        }}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{
          scale: [0.3, 0.95, 0.9, 1, 0.95, 1.1, 1.25, 1.35],
          opacity: [0, 0.55, 0.45, 0.6, 0.55, 0.8, 1, 0],
        }}
        transition={{ duration: D + 0.15, ease: 'easeInOut', times: [0, 0.22, 0.34, 0.46, 0.58, 0.75, 0.95, 1] }}
      />
      {/* twinkles floating around the box while it waits */}
      {TWINKLES.map((t, i) => (
        <motion.div
          key={`tw-${i}`}
          className="absolute"
          style={{
            left: S * t.x,
            top: S * t.y,
            width: S * t.s,
            height: S * t.s,
            marginLeft: -(S * t.s) / 2,
            marginTop: -(S * t.s) / 2,
            background: 'radial-gradient(circle, #fff 0%, rgba(255,236,150,0.9) 35%, rgba(255,236,150,0) 70%)',
            borderRadius: '50%',
          }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: [0, 1, 0], scale: [0, 1.2, 0], y: [0, -S * 0.06, -S * 0.12] }}
          transition={{ delay: 0.3 + t.d, duration: 0.7, repeat: 2, repeatDelay: 0.05 }}
        />
      ))}

      {/* soft flash + light rays at the moment of opening */}
      <motion.div
        className="absolute rounded-full"
        style={{
          inset: -S * 0.4,
          background: 'radial-gradient(circle, rgba(255,246,200,0.95) 0%, rgba(255,220,120,0.5) 40%, rgba(255,220,120,0) 70%)',
        }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.4], opacity: [0, 1, 0] }}
        transition={{ delay: D, duration: 0.7, ease: 'easeOut' }}
      />
      <motion.div
        className="absolute"
        style={{
          inset: -S * 0.9,
          borderRadius: '50%',
          background:
            'repeating-conic-gradient(from 0deg, rgba(255,240,170,0.55) 0deg 8deg, rgba(255,240,170,0) 8deg 24deg)',
          WebkitMaskImage: 'radial-gradient(circle, #000 0%, rgba(0,0,0,0) 68%)',
          maskImage: 'radial-gradient(circle, #000 0%, rgba(0,0,0,0) 68%)',
        }}
        initial={{ scale: 0.2, opacity: 0, rotate: 0 }}
        animate={{ scale: [0.2, 1.1], opacity: [0, 0.9, 0], rotate: 40 }}
        transition={{ delay: D, duration: 0.9, ease: 'easeOut' }}
      />

      {/* shockwave ring */}
      <motion.div
        className="absolute rounded-full"
        style={{
          left: S * 0.1,
          top: S * 0.1,
          width: S * 0.8,
          height: S * 0.8,
          border: `${Math.max(3, S * 0.025)}px solid rgba(255,240,170,0.9)`,
          boxShadow: '0 0 24px rgba(255,220,120,0.8), inset 0 0 24px rgba(255,220,120,0.6)',
        }}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: [0.3, 2.4], opacity: [0.95, 0] }}
        transition={{ delay: D, duration: 0.8, ease: 'easeOut' }}
      />
      {/* column of light shooting up out of the opened box */}
      <motion.div
        className="absolute"
        style={{
          left: S * 0.22,
          width: S * 0.56,
          height: S * 2.4,
          bottom: S * 0.06 + bodyH - S * 0.02,
          transformOrigin: '50% 100%',
          background:
            'linear-gradient(to top, rgba(255,250,210,0.95) 0%, rgba(255,226,130,0.55) 35%, rgba(255,226,130,0) 100%)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent)',
          maskImage: 'linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent)',
          filter: 'blur(4px)',
        }}
        initial={{ scaleY: 0, opacity: 0 }}
        animate={{ scaleY: [0, 1, 1], scaleX: [0.6, 1, 1.6], opacity: [0, 1, 0] }}
        transition={{ delay: D, duration: 0.9, ease: 'easeOut', times: [0, 0.3, 1] }}
      />
      {/* glitter rising with the confetti */}
      {GLITTER.map((g, i) => (
        <motion.div
          key={`gl-${i}`}
          className="absolute rounded-full"
          style={{
            left: S * g.x,
            top: S * 0.5,
            width: S * g.s,
            height: S * g.s,
            background: 'radial-gradient(circle, #fff 0%, rgba(255,230,130,0.9) 40%, rgba(255,230,130,0) 75%)',
          }}
          initial={{ opacity: 0, y: 0, scale: 0 }}
          animate={{ opacity: [0, 1, 0], y: -S * g.up, scale: [0, 1.3, 0.4] }}
          transition={{ delay: D + g.d, duration: 1.1, ease: 'easeOut' }}
        />
      ))}

      {/* entrance: zoom from tiny with a springy overshoot */}
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 0.04, y: S * 0.25 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 170, damping: 7, mass: 0.9 }}
      >
        {/* shake before opening */}
        <motion.div
          className="absolute inset-0"
          style={{ transformOrigin: '50% 90%' }}
          animate={{ rotate: [0, -9, 9, -10, 10, -6, 6, -3, 0], scale: [1, 1.04, 1, 1.05, 1, 1.06, 1, 1.03, 1] }}
          transition={{ delay: 0.75, duration: D - 0.8, ease: 'easeInOut' }}
        >
          {/* box body: swells and vanishes on opening */}
          <motion.div
            className="absolute"
            style={{
              left: S * 0.08,
              bottom: S * 0.06,
              width: S * 0.84,
              height: bodyH,
              borderRadius: S * 0.05,
              background: 'linear-gradient(160deg,#ff6b78 0%,#d62839 60%,#a51526 100%)',
              boxShadow: '0 12px 30px rgba(0,0,0,0.35)',
              transformOrigin: '50% 100%',
            }}
            animate={{ scale: [1, 1.18], opacity: [1, 0] }}
            transition={{ delay: D, duration: 0.35, ease: 'easeOut' }}
          >
            <div
              className="absolute top-0 bottom-0"
              style={{ left: '42%', width: '16%', background: `linear-gradient(90deg,#e9b92c,${ribbon},#e9b92c)` }}
            />
          </motion.div>

          {/* light leaking through the gap under the lid, brighter the harder it shakes */}
          <motion.div
            className="absolute"
            style={{
              left: S * 0.1,
              width: S * 0.8,
              height: S * 0.05,
              bottom: S * 0.06 + bodyH - S * 0.035,
              borderRadius: S,
              background: 'linear-gradient(90deg, rgba(255,230,140,0), #fff6c8 25%, #fff6c8 75%, rgba(255,230,140,0))',
              boxShadow: '0 0 22px 8px rgba(255,214,100,0.85)',
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.25, 0.6, 0.45, 0.95, 1, 0] }}
            transition={{ delay: 0.7, duration: D - 0.7 + 0.2, ease: 'easeIn', times: [0, 0.2, 0.4, 0.55, 0.75, 0.93, 1] }}
          />

          {/* lid + bow: pops off */}
          <motion.div
            className="absolute"
            style={{
              left: S * 0.03,
              bottom: S * 0.06 + bodyH - S * 0.02,
              width: S * 0.94,
              height: lidH,
              borderRadius: S * 0.04,
              background: 'linear-gradient(160deg,#ff7d88 0%,#e23545 60%,#b81c2c 100%)',
              boxShadow: '0 6px 14px rgba(0,0,0,0.3)',
              transformOrigin: '20% 100%',
            }}
            animate={{ y: [0, -S * 0.95, -S * 1.3], x: [0, -S * 0.18, -S * 0.25], rotate: [0, -28, -38], opacity: [1, 1, 0] }}
            transition={{ delay: D, duration: 0.6, ease: 'easeOut', times: [0, 0.7, 1] }}
          >
            <div
              className="absolute top-0 bottom-0"
              style={{ left: '42%', width: '16%', background: `linear-gradient(90deg,#e9b92c,${ribbon},#e9b92c)` }}
            />
            {/* bow */}
            <div
              className="absolute"
              style={{
                left: '50%',
                top: -S * 0.17,
                width: S * 0.3,
                height: S * 0.2,
                marginLeft: -S * 0.15,
              }}
            >
              <div
                className="absolute"
                style={{
                  left: 0,
                  top: 0,
                  width: '52%',
                  height: '100%',
                  borderRadius: '90% 10% 90% 10%',
                  background: `radial-gradient(circle at 60% 60%, #fff0a0, ${ribbon})`,
                  transform: 'rotate(-18deg)',
                }}
              />
              <div
                className="absolute"
                style={{
                  right: 0,
                  top: 0,
                  width: '52%',
                  height: '100%',
                  borderRadius: '10% 90% 10% 90%',
                  background: `radial-gradient(circle at 40% 60%, #fff0a0, ${ribbon})`,
                  transform: 'rotate(18deg)',
                }}
              />
              <div
                className="absolute rounded-full"
                style={{ left: '38%', top: '30%', width: '24%', height: '40%', background: '#e9b92c' }}
              />
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* confetti, ribbons and sparkles flying out of the box */}
      {pieces.map((p, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{
            left: S / 2 - p.w / 2,
            top: S * 0.55,
            width: p.star ? 0 : p.w,
            height: p.star ? 0 : p.h,
            background: p.star ? undefined : p.color,
            borderRadius: p.round ? '50%' : 2,
            color: p.color,
            fontSize: S * 0.1,
            lineHeight: 1,
          }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 0, rotate: 0 }}
          animate={{
            x: [0, p.dx, p.dx * 1.08],
            y: [0, p.dy, p.dy + S * 0.5],
            rotate: [0, p.rot * 0.6, p.rot],
            scale: [0, 1.15, 0.9],
            opacity: [0, 1, 0],
          }}
          transition={{ delay: D, duration: p.dur, ease: 'easeOut', times: [0, 0.55, 1] }}
        >
          {p.star ? '✦' : null}
        </motion.div>
      ))}
    </div>
  );
}
