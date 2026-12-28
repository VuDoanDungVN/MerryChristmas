import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import type { Wish } from '../types/christmas';
import { useStageTheme } from '../lib/stageTheme';

const TOP_N = 10;
const MEDALS = ['🥇', '🥈', '🥉'];
const MEDAL_COLORS = ['#ffd24a', '#dfe6ee', '#e0a063'];
const LEFT_GAP = 12;

/** Wishes ranked by ❤ (most first; on a tie the older wish ranks higher). Wishes without a ❤ are left out. */
export function topWishes(wishes: Wish[], limit = TOP_N): Wish[] {
  return wishes
    .filter((w) => (w.hearts ?? 0) > 0)
    .sort((a, b) => {
      const d = (b.hearts ?? 0) - (a.hearts ?? 0);
      if (d !== 0) return d;
      return (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0);
    })
    .slice(0, limit);
}

const SPARKS = [
  { x: 0.12, y: 0.06, d: 0.15 },
  { x: 0.82, y: 0.1, d: 0.3 },
  { x: 0.5, y: 0.03, d: 0.22 },
  { x: 0.92, y: 0.5, d: 0.4 },
  { x: 0.06, y: 0.55, d: 0.35 },
  { x: 0.7, y: 0.92, d: 0.45 },
];

/**
 * Left-hand "most liked" leaderboard (Top 10), a drawer that slides in from / out to the left edge.
 * The little tab on its right edge stays visible when closed so it can be opened by hand.
 */
export function RankingPanel({
  wishes,
  open,
  onToggle,
  top,
  width,
  height,
  vmin,
  voteUrl,
  renderIcon,
  raised = false,
}: {
  wishes: Wish[];
  open: boolean;
  onToggle: () => void;
  top: number;
  width: number;
  height: number;
  vmin: number;
  voteUrl: string;
  renderIcon: (w: Wish) => React.ReactNode;
  /** Sit above the full-screen wish overlay so the vote QR stays scannable. */
  raised?: boolean;
}) {
  const { palette } = useStageTheme();
  const ranked = useMemo(() => topWishes(wishes), [wishes]);

  const panelW = Math.round(Math.min(310, Math.max(200, width * 0.2)));
  const headH = Math.round(Math.max(32, Math.min(46, vmin * 0.052)));
  const qrSize = Math.round(Math.max(64, Math.min(104, vmin * 0.11)));
  const qrBlockH = qrSize + 58;
  const avail = height - top - headH - qrBlockH - 36;
  const rowH = Math.round(Math.max(32, Math.min(62, avail / TOP_N)));
  const fs = Math.max(11, Math.min(16, rowH * 0.27));
  const icon = Math.round(rowH * 0.78);
  const closedX = -(panelW + LEFT_GAP);

  return (
    <motion.div
      className="absolute pointer-events-none select-none"
      style={{ left: LEFT_GAP, top, width: panelW, zIndex: raised ? 32 : 20 }}
      initial={false}
      animate={{ x: open ? 0 : closedX }}
      transition={
        open
          ? { type: 'spring', stiffness: 150, damping: 17, mass: 0.9 }
          : { duration: 0.5, ease: [0.5, 0, 0.75, 0] }
      }
    >
      <div
        className="relative rounded-2xl overflow-hidden"
        style={{
          background: palette.panelBg,
          color: palette.cardText,
          border: `1px solid ${palette.panelBorder}`,
          boxShadow: '0 8px 28px rgba(0,0,0,0.4), 0 0 22px rgba(255,226,122,0.16)',
          backdropFilter: 'blur(3px)',
        }}
      >
        {/* light sweep + sparkles every time the drawer opens */}
        {open && (
          <>
            <motion.div
              className="absolute inset-y-0 pointer-events-none"
              style={{
                width: '45%',
                background: 'linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,240,170,0.55) 50%, rgba(255,255,255,0) 100%)',
              }}
              initial={{ left: '-50%' }}
              animate={{ left: '130%' }}
              transition={{ delay: 0.35, duration: 0.9, ease: 'easeInOut' }}
            />
            {SPARKS.map((s, i) => (
              <motion.span
                key={i}
                className="absolute pointer-events-none"
                style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, fontSize: fs * 1.1, color: '#fff3b0' }}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: [0, 1, 0], scale: [0, 1.3, 0], rotate: [0, 90, 180] }}
                transition={{ delay: 0.4 + s.d, duration: 0.8 }}
              >
                ✦
              </motion.span>
            ))}
          </>
        )}

        <motion.div
          className="flex items-center justify-center gap-1.5 font-bold text-white tracking-wide"
          style={{ height: headH, fontSize: Math.max(13, headH * 0.4), background: palette.panelHead }}
          animate={open ? { opacity: 1, y: 0 } : { opacity: 0, y: -8 }}
          transition={{ delay: open ? 0.15 : 0, duration: 0.4 }}
        >
          <motion.span
            animate={open ? { scale: [0.2, 1.5, 1], rotate: [-30, 15, 0] } : { scale: 1 }}
            transition={{ delay: 0.25, duration: 0.7, ease: 'easeOut' }}
          >
            🏆
          </motion.span>
          <span>人気ランキング</span>
          <span className="text-[0.7em] font-semibold" style={{ color: palette.highlight }}>TOP {TOP_N}</span>
        </motion.div>

        {ranked.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center text-center text-white/80 px-3"
            style={{ height: rowH * 3, fontSize: fs }}
          >
            <span style={{ fontSize: fs * 2 }}>🤍</span>
            <span>❤を集めたメッセージが</span>
            <span>ここに表示されます</span>
          </div>
        ) : (
          <ul className="m-0 list-none" style={{ padding: '4px 0' }}>
            {ranked.map((w, i) => (
              <motion.li
                key={w.id}
                layout="position"
                initial={false}
                animate={open ? { opacity: 1, x: 0, scale: 1 } : { opacity: 0, x: -40, scale: 0.96 }}
                transition={
                  open
                    ? { delay: 0.3 + i * 0.07, type: 'spring', stiffness: 220, damping: 18 }
                    : { duration: 0.2 }
                }
                className="relative flex items-center gap-1.5 px-2"
                style={{
                  height: rowH,
                  background: i < 3 ? `linear-gradient(90deg, ${MEDAL_COLORS[i]}2e, transparent)` : undefined,
                }}
              >
                <div
                  className="shrink-0 text-center font-bold tabular-nums"
                  style={{
                    width: fs * 1.9,
                    fontSize: i < 3 ? fs * 1.55 : fs * 1.05,
                    color: i < 3 ? MEDAL_COLORS[i] : 'rgba(255,255,255,0.75)',
                  }}
                >
                  {i < 3 ? MEDALS[i] : i + 1}
                </div>
                <div className="shrink-0 relative" style={{ width: icon, height: icon }}>
                  {renderIcon(w)}
                </div>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="truncate font-semibold text-white" style={{ fontSize: fs }}>
                    {w.authorName}
                  </div>
                  <div className="truncate text-white/75" style={{ fontSize: fs * 0.85 }}>
                    {w.message}
                  </div>
                </div>
                <div
                  className="shrink-0 flex items-center gap-0.5 font-bold tabular-nums"
                  style={{ fontSize: fs * 1.05, color: '#ff8fa3' }}
                >
                  <span style={{ fontSize: fs }}>❤️</span>
                  {w.hearts ?? 0}
                </div>
              </motion.li>
            ))}
          </ul>
        )}

        {/* QR: everyone can open the full list of wishes and vote */}
        <motion.div
          className="flex flex-col items-center gap-1 px-2 pt-2 pb-2.5"
          style={{ borderTop: `1px solid ${palette.panelBorder}`, background: palette.panelHead }}
          animate={open ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          transition={{ delay: open ? 0.3 + Math.max(1, ranked.length) * 0.07 + 0.1 : 0, duration: 0.4 }}
        >
          <div className="bg-white rounded-xl p-1.5 shadow-md">
            <QRCodeSVG value={voteUrl} size={qrSize} level="M" bgColor="#FFFFFF" fgColor="#111827" />
          </div>
          <span className="text-center font-semibold text-white/95 leading-tight" style={{ fontSize: fs * 0.9 }}>
            全員のメッセージを見て投票しよう
          </span>
          <span className="text-center" style={{ fontSize: fs * 0.78, color: palette.highlight }}>
            1メッセージにつき1票 (取り消し不可)
          </span>
        </motion.div>
      </div>

      {/* handle: always reachable at the screen's left edge */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={open ? 'ランキングを閉じる' : 'ランキングを開く'}
        aria-expanded={open}
        className="absolute pointer-events-auto cursor-pointer flex items-center justify-center rounded-r-xl text-white font-bold active:scale-95 transition-transform"
        style={{
          left: panelW - 1,
          top: 8,
          width: Math.max(26, headH * 0.8),
          height: Math.max(56, headH * 1.7),
          background: palette.accent,
          color: palette.accentText,
          boxShadow: '2px 2px 10px rgba(0,0,0,0.35)',
          fontSize: Math.max(14, headH * 0.45),
        }}
      >
        {open ? '◀' : '🏆'}
      </button>
    </motion.div>
  );
}
