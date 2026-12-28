import { useEffect, useMemo, useRef, useState } from 'react';
import { FramedCard } from './FramedCard';

/* ---------- Countdown to the new year ---------- */

const pad = (n: number) => String(n).padStart(2, '0');
const DAY = 86_400_000;

/**
 * Ticks every second against the moment the new year starts (`iso`, empty = no countdown).
 * `onStart` fires once when the clock passes it while the page is open.
 * `started` stays true for the 24 h after midnight (the 初日の出 period; also true when the page is opened in that window).
 * Test hook: ?countdown=SECONDS makes the target that many seconds away.
 */
export function useNewYear(iso: string, onStart: () => void) {
  const fake = useMemo(() => {
    const v = Number(new URLSearchParams(window.location.search).get('countdown'));
    return Number.isFinite(v) && v > 0 ? Date.now() + v * 1000 : 0;
  }, []);
  const [now, setNow] = useState(() => Date.now());
  const firedRef = useRef(false);
  const wasBefore = useRef<boolean | null>(null);
  const cb = useRef(onStart);
  cb.current = onStart;

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const parsed = Date.parse(iso);
  const target = fake || (Number.isFinite(parsed) ? parsed : 0);
  const ms = target ? target - now : 0;

  useEffect(() => {
    if (!target) return;
    const before = ms > 0;
    if (wasBefore.current === true && !before && !firedRef.current) {
      firedRef.current = true;
      cb.current();
    }
    wasBefore.current = before;
  }, [ms, target]);

  return {
    enabled: target > 0,
    ms,
    started: target > 0 && ms <= 0 && ms > -DAY,
    over: target > 0 && ms <= -DAY,
  };
}

/** "あと X日 HH:MM:SS" pill under the lights; after midnight it greets the new year for a day. */
export function NewYearCountdown({
  top,
  compact,
  small = false,
  fontSize,
  ms,
  started,
  over,
}: {
  top: number;
  compact: boolean;
  /** A smaller pill (used under the logo). */
  small?: boolean;
  /** Text size in px (chosen on the main screen). */
  fontSize?: number;
  ms: number;
  started: boolean;
  over: boolean;
}) {
  if (over) return null;
  let text: string;
  if (started) text = '🎍 あけましておめでとうございます 2027 🎍';
  else {
    const s = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    text = `🎍 2027年まであと ${d > 0 ? `${d}日 ` : ''}${pad(h)}:${pad(m)}:${pad(s % 60)}`;
  }
  const size = (fontSize ?? (compact ? 18 : 30));
  return (
    <div className="absolute left-1/2 -translate-x-1/2 z-30 pointer-events-none whitespace-nowrap" style={{ top }}>
      <FramedCard
        frame="gold"
        fx
        radius={Math.round(size * 0.95)}
        cornerSize={Math.round(size * 0.6)}
        className="rounded-full font-semibold"
        style={{
          padding: compact ? '4px 14px' : '8px 26px',
          fontSize: size,
          color: '#ffe9a8',
          letterSpacing: '0.03em',
        }}
      >
        {text}
      </FramedCard>
    </div>
  );
}
