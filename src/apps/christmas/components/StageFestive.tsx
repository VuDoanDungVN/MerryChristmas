import { useEffect, useMemo, useRef, useState } from 'react';
import { FramedCard } from './FramedCard';


/* ---------- Countdown to Christmas ---------- */

function christmasTarget(now: Date) {
  const y = now.getFullYear();
  const t = new Date(y, 11, 25, 0, 0, 0);
  const end = new Date(y, 11, 26, 0, 0, 0);
  return now >= end ? new Date(y + 1, 11, 25, 0, 0, 0) : t;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * "X days to Christmas" pill. `onChristmas` fires once when the clock passes midnight on the 25th
 * while the page is open. (Test hook: ?countdown=SECONDS makes the target that many seconds away.)
 */
export function ChristmasCountdown({
  top,
  compact,
  small = false,
  fontSize,
  onChristmas,
}: {
  top: number;
  compact: boolean;
  /** A smaller pill (used under the logo). */
  small?: boolean;
  /** Text size in px (chosen on the main screen). */
  fontSize?: number;
  onChristmas: () => void;
}) {
  const fake = useMemo(() => {
    const v = Number(new URLSearchParams(window.location.search).get('countdown'));
    return Number.isFinite(v) && v > 0 ? Date.now() + v * 1000 : 0;
  }, []);
  const [now, setNow] = useState(() => Date.now());
  const firedRef = useRef(false);
  const cb = useRef(onChristmas);
  cb.current = onChristmas;
  const wasBefore = useRef<boolean | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const target = fake ? fake : christmasTarget(new Date(now)).getTime();
  const ms = target - now;
  const isDay = fake ? ms <= 0 : new Date(now).getMonth() === 11 && new Date(now).getDate() === 25;

  useEffect(() => {
    const before = ms > 0;
    if (wasBefore.current === true && !before && !firedRef.current) {
      firedRef.current = true;
      cb.current();
    }
    wasBefore.current = before;
  }, [ms]);

  let text: string;
  if (isDay) text = '🎄 メリークリスマス! 🎅';
  else {
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    text = `🎄 クリスマスまであと ${d}日 ${pad(h)}:${pad(m)}:${pad(s % 60)}`;
  }
  const size = (fontSize ?? (compact ? 18 : 30));
  return (
    <div className="absolute left-1/2 -translate-x-1/2 z-30 pointer-events-none whitespace-nowrap" style={{ top }}>
      <FramedCard
        frame="lights"
        fx
        radius={Math.round(size * 0.95)}
        cornerSize={Math.round(size * 0.6)}
        className="rounded-full font-semibold"
        style={{
          padding: compact ? '4px 14px' : '8px 26px',
          fontSize: size,
          color: '#fff',
          letterSpacing: '0.03em',
        }}
      >
        {text}
      </FramedCard>
    </div>
  );
}
