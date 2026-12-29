import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LogIn, LogOut, Maximize2, Minimize2, Minus, Plus, QrCode, ZoomIn, ZoomOut, Rabbit, Turtle, Settings, UserRound, Volume2, VolumeX } from 'lucide-react';
import { festiveAudio } from '../lib/christmasAudio';
import { playlist } from '../lib/playlistPlayer';
import { CelebrationCanvas, type CelebrationEffect } from './CelebrationCanvas';
import { GiftBurst, GIFT_REVEAL_S } from './GiftBurst';
import { RankingPanel } from './RankingPanel';
import { CrowdLayer } from './CrowdLayer';
import { ChristmasQr, christmasQrFootprint } from './ChristmasQr';
import { StarSparkles } from './StarSparkles';
import { bgGradient, useStageTheme } from '../lib/stageTheme';
import { MirrorStrip, rng, Snowflakes } from './StageBackdrop';
import { WashiBackdrop, WaveBand } from './WashiBackdrop';
import { LanternRow } from './LanternRow';
import { NewYearCountdown, useNewYear } from './StageFestive';
import { chime, shogatsu, ting } from '../lib/sfx';
import { FORTUNES, WISH_KINDS } from '../lib/wishStyle';
import { FramedCard } from './FramedCard';
import { saveStageSettings, useTopWishes } from '../hooks/useEventData';
import { ChristmasShapeGraphic, CHRISTMAS_STICKERS } from '../lib/christmasIcons';
import { getSubmitUrl, getVoteUrl } from '../lib/submitUrl';
import { MESSAGE_WHITESPACE } from '../lib/wishStyle';
import type { CustomIcon, StageSettings, Wish } from '../types/christmas';

interface PublicStageProps {
  settings: StageSettings;
  wishes: Wish[];
  wishesLoading: boolean;
  /** Icons switched off in the admin page, and their wishes, are not shown. */
  isIconHidden: (shapeId: string) => boolean;
  customIcons: CustomIcon[];
  /** Signed in with a role (admin / manager): only then is the settings button shown. */
  canManage?: boolean;
  /** Not signed in (and the sign-in state is known): show the login button next to where the settings button goes. */
  showLogin?: boolean;
  /** The signed-in user (shown as a user icon with a small menu: name + logout). */
  account?: { name: string; email: string | null; role: 'admin' | 'manager' | null } | null;
  onSignOut?: () => void | Promise<void>;
  onNavigateMode: (mode: 'display' | 'submit' | 'admin') => void;
}

// Random wishes: each one is shown for 5s, then the screen waits 10s before the next one.
const FEATURE_MS = 5000;
const IDLE_MS = 10000;
const SCALE_DEFAULT = 0.8; // 80% on PC and phones
const SCALE_MIN = 0.5;
const SCALE_MAX = 2;
const SCALE_STEP = 0.1;
const SPEED_DEFAULT = 0.2;
const SPEED_MIN = 0.2;
const SPEED_MAX = 4;
const SPEED_STEP = 0.2;
const MILESTONES = [10, 25, 50, 100, 150, 200, 300, 400, 500];
// No cap on wishes. The newest LIVE_WISHES are bouncing stickers (a screen can animate a few hundred DOM elements);
// older ones are painted on one canvas behind them (CrowdLayer). The more wishes, the smaller the stickers get.
const LIVE_WISHES = 600;
// Placeholder stickers leave one by one, in this fixed (pre-shuffled) order, as real wishes arrive.
const DECOR_ORDER: string[] = (() => {
  const rand = rng(20261225);
  const ids = CHRISTMAS_STICKERS.map((st) => st.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
})();
// A freshly sent wish takes the centre of the screen: gift-box intro, then 5 seconds with the wish revealed.
const BURST_MS = 5000 + Math.round(GIFT_REVEAL_S * 1000);
// Temporarily hidden (NOT removed): fireworks / snow shown with a new wish. Set to true to bring them back.
const SHOW_BURST_FIREWORKS_SNOW = false;
// Left-hand Top 10 ranking of the most-liked wishes. Set to false to hide it.
const SHOW_RANKING = false;
// Company logo at the top centre of the main screen (public/stage/occ*.png). Set to false to hide it.
const SHOW_LOGO = true;
// The ranking drawer closes by itself: stays shut for 40 s, then opens for 20 s, and repeats.
const RANK_CLOSED_MS = 40000;
const RANK_OPEN_MS = 20000;
const EFFECTS: CelebrationEffect[] = ['fireworks', 'snow', 'both'];

interface Featured {
  wish: Wish;
  /** true = just sent by a guest: zoom in at the centre, push icons aside, fireworks / snow. */
  burst: boolean;
  effect: CelebrationEffect;
  nonce: number;
}

interface PushRect {
  cx: number;
  cy: number;
  hw: number;
  hh: number;
}

/**
 * Wish photo. Photos sent before faces became circular are tall ovals; stretch them sideways
 * (by their measured opaque width/height ratio) so they show as circles.
 */
function WishPhoto({ src, className, plain }: { src: string; className?: string; plain: boolean }) {
  const [fix, setFix] = useState(1);
  useEffect(() => {
    if (!plain) return;
    let alive = true;
    const img = new Image();
    img.onload = () => {
      const S = 48;
      const c = document.createElement('canvas');
      c.width = S;
      c.height = S;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, S, S);
      const d = ctx.getImageData(0, 0, S, S).data;
      let x0 = S, x1 = -1, y0 = S, y1 = -1;
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          if (d[(y * S + x) * 4 + 3] > 40) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      if (x1 < 0 || !alive) return;
      const ratio = (y1 - y0 + 1) / (x1 - x0 + 1);
      // Only a plain oval photo (no costume) is that tall; costume pictures are not corrected.
      if (ratio > 1.12 && ratio < 1.3 && x0 > 1 && x1 < S - 2) setFix(ratio);
    };
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src, plain]);
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      className={`${className ?? ''} object-contain select-none`}
      style={fix !== 1 ? { transform: `scaleX(${fix})` } : undefined}
    />
  );
}

/** Heart count of the wish on show. Display only: voting is done from the vote page (reached by the QR code). */
function HeartCount({ wish, vmin }: { wish: Wish; vmin: number }) {
  const fs = Math.max(16, Math.min(30, vmin * 0.04));
  return (
    <div
      className="self-center mt-3 inline-flex items-center gap-2 rounded-full pointer-events-none select-none"
      style={{ padding: `${fs * 0.3}px ${fs * 0.9}px`, background: 'rgba(0,0,0,0.35)', fontSize: fs, color: '#fff' }}
    >
      <span style={{ color: '#ffd0d8' }}>🤍</span>
      <span className="tabular-nums font-semibold">{wish.hearts ?? 0}</span>
    </div>
  );
}

/** "◯◯さんへ" for thank-yous / お年玉, otherwise just the sender. */
function Byline({ wish, fontSize, className = '' }: { wish: Wish; fontSize: number; className?: string }) {
  const kind = wish.kind ?? 'wish';
  if (kind === 'wish') {
    return (
      <div className={`self-end mr-3 font-medium tracking-[0.08em] text-white drop-shadow ${className}`} style={{ fontSize }}>
        {wish.authorName}
      </div>
    );
  }
  const info = WISH_KINDS.find((k) => k.id === kind);
  return (
    <div className={`self-stretch mx-3 mb-1.5 flex items-center justify-between gap-3 text-white drop-shadow ${className}`} style={{ fontSize }}>
      <span
        className="rounded-full px-3 py-0.5 font-bold whitespace-nowrap"
        style={{
          fontSize: fontSize * 0.92,
          background: kind === 'otoshidama' ? '#d7263d' : '#f5c26b',
          color: kind === 'otoshidama' ? '#fff6e0' : '#4a141b',
          border: '1px solid rgba(255,230,160,0.8)',
        }}
      >
        {info?.emoji} {wish.toName ? `${wish.toName} さんへ` : info?.label}
      </span>
      <span className="font-medium tracking-wide truncate">from {wish.authorName}</span>
    </div>
  );
}

/** Kanji of the year (今年の一字), omikuji result and the first-sunrise tag, pinned around a sticker. */
function WishBadges({ wish, size, dawn }: { wish: Wish; size: number; dawn: boolean }) {
  const f = wish.fortune ? FORTUNES[wish.fortune] : null;
  return (
    <>
      {wish.kanji && (
        <div
          className="absolute pointer-events-none ny-seal"
          style={{ right: -size * 0.08, top: -size * 0.05, width: size * 0.38, height: size * 0.38, zIndex: 5 }}
        >
          <span className="ny-brush" style={{ fontSize: size * 0.25, lineHeight: 1 }}>{wish.kanji}</span>
          <span style={{ fontSize: Math.max(8, size * 0.04), color: '#d7263d', fontWeight: 700 }}>今年の一字</span>
        </div>
      )}
      {f && (
        <div
          className="absolute pointer-events-none ny-stamp ny-brush"
          style={{ left: -size * 0.05, bottom: size * 0.02, fontSize: size * 0.13, padding: `${size * 0.01}px ${size * 0.045}px`, zIndex: 5, whiteSpace: 'nowrap' }}
        >
          {f.label}
        </div>
      )}
      {dawn && (
        <div
          className="absolute pointer-events-none rounded-full font-bold whitespace-nowrap"
          style={{ left: '50%', top: -size * 0.1, zIndex: 5, transform: 'translateX(-50%)', fontSize: Math.max(11, size * 0.06), padding: '2px 12px', background: 'linear-gradient(90deg,#f6b93b,#ff7a59)', color: '#4a141b', boxShadow: '0 0 14px rgba(246,185,59,0.8)' }}
        >
          🌅 初日の出
        </div>
      )}
    </>
  );
}

/** First sunrise of the year: a warm rising sun with slowly turning rays behind the sticker. */
function SunriseGlow({ size }: { size: number }) {
  return (
    <div className="absolute pointer-events-none" style={{ inset: '-38%' }} aria-hidden="true">
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: 'repeating-conic-gradient(from 0deg, rgba(255,214,120,0.38) 0deg 7deg, rgba(255,214,120,0) 7deg 18deg)',
          WebkitMaskImage: 'radial-gradient(circle closest-side, #000 25%, transparent 100%)',
          maskImage: 'radial-gradient(circle closest-side, #000 25%, transparent 100%)',
          animation: 'ny-rays 40s linear infinite',
        }}
      />
      <div
        className="absolute rounded-full"
        style={{ inset: '22%', background: 'radial-gradient(circle closest-side, rgba(255,236,170,0.75), rgba(255,170,70,0.28) 60%, rgba(255,170,70,0))', width: undefined }}
      />
    </div>
  );
}

export function WishGraphic({
  wish,
  shapeId,
  customIcons,
  className,
}: {
  wish: Wish | null;
  shapeId: string;
  customIcons: CustomIcon[];
  className?: string;
}) {
  if (wish?.imageData) {
    return <WishPhoto src={wish.imageData} className={className} plain={shapeId === 'selfie-none'} />;
  }
  return <ChristmasShapeGraphic shapeId={shapeId} customIcons={customIcons} className={className} />;
}

/** Deterministic hash so every screen derives the same motion for the same sticker. */
function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

interface Drifter {
  key: string;
  shapeId: string;
  wish: Wish | null;
  scale: number;
}

function makeDrifter(key: string, shapeId: string, wish: Wish | null): Drifter {
  const r = rng(hashString(key));
  // Loved wishes (❤) grow a little, up to +40%.
  const grow = 1 + Math.min(8, wish?.hearts ?? 0) * 0.05;
  return { key, shapeId, wish, scale: (0.85 + r() * 0.3) * grow };
}

function wishMessageStyle(message: string, vmin: number): React.CSSProperties {
  const len = message.length;
  const factor = len <= 28 ? 1 : len <= 60 ? 0.82 : len <= 100 ? 0.66 : 0.54;
  return { fontSize: Math.max(18, vmin * 0.075 * factor), lineHeight: 1.25 };
}

/**
 * Message text that never runs past `lines` lines (default 2): it starts at `fontSize` and shrinks until it fits,
 * so a long wish gets smaller letters instead of a taller card that breaks the frame.
 */
export function FitMessage({
  text,
  fontSize,
  lines = 2,
  className,
}: {
  text: string;
  fontSize: number;
  lines?: number;
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const [fs, setFs] = useState(fontSize);
  // Guest line breaks are kept only while they fit; more breaks than `lines` are read as spaces.
  const shown = text.trim().split(/\n/).length > lines ? text.replace(/\s*\n+\s*/g, ' ') : text;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const LH = 1.25;
    let f = fontSize;
    el.style.fontSize = `${f}px`;
    let guard = 0;
    // offsetHeight is layout height, so it ignores the entrance animation's scale transform
    while (el.offsetHeight > f * LH * lines + 1 && f > 7 && guard++ < 80) {
      f = Math.max(7, f * 0.94);
      el.style.fontSize = `${f}px`;
    }
    setFs(f);
  }, [shown, fontSize, lines]);
  return (
    <p
      ref={ref}
      className={className}
      style={{
        fontSize: fs,
        lineHeight: 1.25,
        maxWidth: '100%',
        overflowWrap: 'anywhere',
        overflow: 'hidden',
        maxHeight: `calc(${lines * 1.25}em + 3px)`,
        ...MESSAGE_WHITESPACE,
      }}
    >
      {shown}
    </p>
  );
}

export function PublicStage({
  settings,
  wishes: allWishes,
  wishesLoading,
  isIconHidden,
  customIcons,
  canManage = false,
  showLogin = false,
  account = null,
  onSignOut,
  onNavigateMode,
}: PublicStageProps) {
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!accountOpen) return;
    const close = (e: PointerEvent) => {
      if (!accountRef.current?.contains(e.target as Node)) setAccountOpen(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [accountOpen]);
  useEffect(() => {
    if (!account) setAccountOpen(false);
  }, [account]);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const likedList = useTopWishes(true); // ranking: most-liked wishes of all time, not just the ones on screen
  const wishes = useMemo(() => allWishes.filter((w) => !isIconHidden(w.shapeId)), [allWishes, isIconHidden]);
  const topList = useMemo(
    () => (wishesLoading ? [] : likedList.filter((w) => !isIconHidden(w.shapeId))),
    [likedList, isIconHidden, wishesLoading],
  );
  const decorOrder = useMemo(() => DECOR_ORDER.filter((id) => !isIconHidden(id)), [isIconHidden]);
  const decorCount = decorOrder.length;
  const [size, setSize] = useState({ width: 1280, height: 720 });
  const [featured, setFeatured] = useState<Featured | null>(null);
  const [tick, setTick] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const userStoppedRef = useRef(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [milestone, setMilestone] = useState<{ n: number; key: number } | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const prevCountRef = useRef<number | null>(null);
  const [landedIds, setLandedIds] = useState<Set<string>>(new Set());
  const [scaleHint, setScaleHint] = useState(false);
  const [qrHint, setQrHint] = useState(false);
  const [msgHint, setMsgHint] = useState<'font' | 'width' | 'count' | null>(null);
  const [speedHint, setSpeedHint] = useState(false);
  // The on-screen size / speed / music buttons are admin controls: they write to the shared settings
  // (Firestore), so every screen of this event follows. Other screens only show the result.
  type Knobs = Partial<Pick<StageSettings, 'iconScale' | 'iconSpeed' | 'qrScale' | 'messageFontScale' | 'messageBoxScale' | 'countdownSize' | 'musicOff'>>;
  const isAdmin = account?.role === 'admin';
  const [knobDraft, setKnobDraft] = useState<Knobs>({});
  const knobDraftRef = useRef<Knobs>({});
  const knobTimer = useRef(0);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const setKnobs = (patch: Knobs) => {
    knobDraftRef.current = { ...knobDraftRef.current, ...patch };
    setKnobDraft(knobDraftRef.current);
    window.clearTimeout(knobTimer.current);
    knobTimer.current = window.setTimeout(async () => {
      const sent = knobDraftRef.current;
      try {
        const { updatedAt: _u, ...rest } = settingsRef.current;
        await saveStageSettings({ ...rest, ...sent });
      } catch (err) {
        console.error('Could not save the screen setting', err);
      } finally {
        // Once saved, the live settings carry the value; until then the draft keeps the screen responsive.
        if (knobDraftRef.current === sent) {
          knobDraftRef.current = {};
          setKnobDraft({});
        }
      }
    }, 450);
  };
  const iconScale = knobDraft.iconScale ?? settings.iconScale ?? SCALE_DEFAULT;
  const iconSpeed = knobDraft.iconSpeed ?? settings.iconSpeed ?? SPEED_DEFAULT;
  const qrLocal = knobDraft.qrScale ?? null;
  const msgFontLocal = knobDraft.messageFontScale ?? null;
  const msgBoxLocal = knobDraft.messageBoxScale ?? null;
  const cdRaw = knobDraft.countdownSize ?? settings.countdownSize ?? 30;
  const cdSize = window.innerWidth < 520 ? Math.min(cdRaw, 18) : cdRaw;
  const musicOff = knobDraft.musicOff ?? Boolean(settings.musicOff);
  // Latest values for handlers that outlive a render (keyboard shortcuts).
  const live = useRef({ isAdmin, iconScale, iconSpeed, cdRaw, qr: 1, font: 1, box: 1, setKnobs });
  live.current = {
    isAdmin, iconScale, iconSpeed, cdRaw,
    qr: knobDraft.qrScale ?? settings.qrScale ?? 1,
    font: knobDraft.messageFontScale ?? settings.messageFontScale ?? 1,
    box: knobDraft.messageBoxScale ?? settings.messageBoxScale ?? 1,
    setKnobs,
  };
  const musicOffRef = useRef(musicOff);
  musicOffRef.current = musicOff;
  const attemptMusicRef = useRef<() => Promise<void>>(async () => undefined);
  const changeCd = (delta: number) => {
    const l = live.current;
    if (!l.isAdmin) return;
    l.setKnobs({ countdownSize: Math.min(80, Math.max(12, l.cdRaw + delta)) });
    setSpeedHint(false);
    setScaleHint(false);
    setQrHint(false);
    setMsgHint('count');
  };


  const queueRef = useRef<Wish[]>([]);
  const seenRef = useRef<Set<string>>(new Set());
  const initRef = useRef(false);
  const rotRef = useRef(0);
  const wishesRef = useRef<Wish[]>(wishes);
  wishesRef.current = wishes;
  const featuredRef = useRef<Featured | null>(null);
  featuredRef.current = featured;
  const nonceRef = useRef(0);
  // decorBase: placeholders already removed from the scene. landed: real wishes that have landed.
  // Placeholders in [decorBase, landed) are fading out; the scene itself is only rebuilt on arrivals.
  const [decorBase, setDecorBase] = useState(0);
  const [landed, setLanded] = useState(0);
  const landedRef = useRef(0);
  const pendingRef = useRef<Set<string>>(new Set());
  const hiddenRef = useRef<Set<string>>(new Set());
  const lastShownRef = useRef<string | null>(null);
  const pushRectRef = useRef<PushRect | null>(null);
  // Where the spotlight sticker sat on screen, and a hook into the physics to drop its drifter there.
  const burstCenterRef = useRef({ x: 0, y: 0 });
  const placeRef = useRef<((key: string, x: number, y: number) => void) | null>(null);

  /** Close the spotlight. A freshly sent wish lands in the sim exactly where it was shown, then drifts on. */
  const endFeatured = () => {
    const cur = featuredRef.current;
    if (cur?.burst) {
      placeRef.current?.(`wish-${cur.wish.id}`, burstCenterRef.current.x, burstCenterRef.current.y);
      setLandedIds((prev) => new Set(prev).add(cur.wish.id));
      // One placeholder makes way for the real sticker that just landed.
      if (pendingRef.current.delete(cur.wish.id)) {
        landedRef.current += 1;
        setLanded(landedRef.current);
      }
    }
    setFeatured(null);
  };

  const show = (wish: Wish, burst: boolean) => {
    nonceRef.current += 1;
    lastShownRef.current = wish.id;
    if (burst && !userStoppedRef.current) chime();
    setFeatured({
      wish,
      burst,
      effect:
        burst && wish.entrance === 'fireworks'
          ? 'fireworks'
          : burst && wish.entrance === 'drop'
            ? 'snow'
            : EFFECTS[Math.floor(Math.random() * EFFECTS.length)],
      nonce: nonceRef.current,
    });
  };

  const { palette } = useStageTheme();
  const ny = useNewYear(settings.newYearAt, () => setCelebrate(true));
  const newYearMs = Date.parse(settings.newYearAt);
  /** A wish sent after the stroke of midnight is shown as the first sunrise of the year. */
  const isDawn = (w: Wish) => ny.started && Number.isFinite(newYearMs) && (w.createdAt?.toMillis() ?? 0) >= newYearMs;
  const submitUrl = useMemo(() => getSubmitUrl(), []);
  const voteUrl = useMemo(() => getVoteUrl(), []);
  const [rankOpen, setRankOpen] = useState(false);
  // Toggling by hand simply restarts the countdown of the new state.
  useEffect(() => {
    const t = window.setTimeout(() => setRankOpen((v) => !v), rankOpen ? RANK_OPEN_MS : RANK_CLOSED_MS);
    return () => window.clearTimeout(t);
  }, [rankOpen]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    festiveAudio.setTrack(settings.musicTrack);
  }, [settings.musicTrack]);

  useEffect(
    () => () => {
      festiveAudio.stop();
      playlist.stop();
    },
    [],
  );

  // Imported songs start by themselves. Browsers only allow sound after a user gesture, so when
  // autoplay is blocked the first click / key press / touch on the screen starts the music.
  useEffect(() => {
    let cancelled = false;
    let armed = false;
    const offs: Array<() => void> = [];
    const disarm = () => {
      armed = false;
      offs.splice(0).forEach((off) => off());
    };
    const attempt = async () => {
      if (cancelled || musicOffRef.current || userStoppedRef.current || !playlist.hasTracks() || playlist.isPlaying()) return;
      festiveAudio.stop(); // never layer the built-in tune over the imported songs
      if (await playlist.start()) {
        if (!cancelled) setMusicPlaying(true);
        disarm();
        return;
      }
      if (armed || cancelled) return;
      armed = true;
      const onGesture = () => {
        disarm();
        void attempt();
      };
      for (const ev of ['pointerdown', 'keydown', 'touchstart'] as const) {
        window.addEventListener(ev, onGesture, { once: true });
        offs.push(() => window.removeEventListener(ev, onGesture));
      }
    };
    attemptMusicRef.current = attempt;
    void playlist.reload().then(attempt);
    let hadTracks = false;
    const unsub = playlist.subscribe(() => {
      if (cancelled) return;
      setMusicPlaying(playlist.isPlaying() || festiveAudio.isPlaying());
      // Songs were just imported: start them without waiting for another click.
      if (playlist.hasTracks() && !hadTracks) void attempt();
      hadTracks = playlist.hasTracks();
    });
    return () => {
      cancelled = true;
      disarm();
      unsub();
    };
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // New wishes jump the queue and are shown in the spotlight.
  useEffect(() => {
    if (wishesLoading) return;
    if (!initRef.current) {
      initRef.current = true;
      allWishes.forEach((w) => seenRef.current.add(w.id));
      landedRef.current = wishes.length;
      setLanded(wishes.length);
      setDecorBase(Math.min(decorCount, wishes.length));
      return;
    }
    allWishes.forEach((w) => {
      if (isIconHidden(w.shapeId)) seenRef.current.add(w.id);
    });
    queueRef.current = queueRef.current.filter((w) => !isIconHidden(w.shapeId));
    if (featuredRef.current && isIconHidden(featuredRef.current.wish.shapeId)) setFeatured(null);
    const fresh = wishes.filter((w) => !seenRef.current.has(w.id) && w.createdAt);
    fresh.forEach((w) => {
      seenRef.current.add(w.id);
      pendingRef.current.add(w.id);
    });
    // Wishes deleted in the admin page: forget them, and let placeholders come back if needed.
    const present = new Set(wishes.map((w) => w.id));
    pendingRef.current.forEach((id) => {
      if (!present.has(id)) pendingRef.current.delete(id);
    });
    const settled = Math.max(0, wishes.length - pendingRef.current.size);
    if (settled !== landedRef.current) {
      landedRef.current = settled;
      setLanded(settled);
      setDecorBase(Math.min(decorCount, settled));
    }
    if (fresh.length === 0) return;
    // The scene is rebuilt for the new sticker; placeholders already replaced stay gone.
    setDecorBase(Math.min(decorCount, landedRef.current));
    queueRef.current.push(...fresh.reverse());
    // A new wish takes over the centre immediately, unless another new wish is still on screen.
    const current = featuredRef.current;
    if (!current || !current.burst) {
      const next = queueRef.current.shift();
      if (next) show(next, true);
    }
    setTick((t) => t + 1);
  }, [wishes, allWishes, isIconHidden, wishesLoading]);

  // Milestones: a firework show when the wish count crosses 10, 25, 50, 100...
  useEffect(() => {
    if (wishesLoading) return;
    const n = wishes.length;
    const prev = prevCountRef.current;
    prevCountRef.current = n;
    if (prev === null || n <= prev) return;
    const hit = MILESTONES.filter((m) => prev < m && n >= m).pop();
    if (hit) setMilestone({ n: hit, key: Date.now() });
  }, [wishes.length, wishesLoading]);
  useEffect(() => {
    if (!milestone) return;
    const t = window.setTimeout(() => setMilestone(null), 7000);
    return () => window.clearTimeout(t);
  }, [milestone]);
  useEffect(() => {
    if (!celebrate) return;
    if (!userStoppedRef.current) shogatsu();
    const t = window.setTimeout(() => setCelebrate(false), 20000);
    return () => window.clearTimeout(t);
  }, [celebrate]);

  // Spotlight scheduler: show a wish, hide it, wait, repeat. New wishes jump the queue.
  useEffect(() => {
    if (featured) {
      const t = window.setTimeout(endFeatured, featured.burst ? BURST_MS : FEATURE_MS);
      return () => window.clearTimeout(t);
    }
    const delay = queueRef.current.length > 0 ? 500 : IDLE_MS;
    const t = window.setTimeout(() => {
      const next = queueRef.current.shift();
      if (next) {
        show(next, true);
        return;
      }
      // Otherwise pick a random wish (pinned ones are twice as likely, no immediate repeats).
      const all = wishesRef.current;
      const pool = all.flatMap((w) => (w.pinned ? [w, w] : [w])).filter((w) => w.id !== lastShownRef.current);
      const list = pool.length > 0 ? pool : all;
      if (list.length > 0) {
        show(list[Math.floor(Math.random() * list.length)], false);
      } else {
        setTick((x) => x + 1);
      }
    }, delay);
    return () => window.clearTimeout(t);
  }, [featured, tick]);

  const changeScale = (delta: number) => {
    const l = live.current;
    if (!l.isAdmin) return;
    l.setKnobs({ iconScale: Math.round(Math.min(SCALE_MAX, Math.max(SCALE_MIN, l.iconScale + delta)) * 10) / 10 });
    setSpeedHint(false);
    setScaleHint(true);
  };

  const changeSpeed = (delta: number) => {
    const l = live.current;
    if (!l.isAdmin) return;
    l.setKnobs({ iconSpeed: Math.round(Math.min(SPEED_MAX, Math.max(SPEED_MIN, l.iconSpeed + delta)) * 10) / 10 });
    setScaleHint(false);
    setSpeedHint(true);
  };

  useEffect(() => {
    if (!speedHint) return;
    const t = window.setTimeout(() => setSpeedHint(false), 1500);
    return () => window.clearTimeout(t);
  }, [speedHint, iconSpeed]);

  useEffect(() => {
    if (!scaleHint) return;
    const t = window.setTimeout(() => setScaleHint(false), 1500);
    return () => window.clearTimeout(t);
  }, [scaleHint, iconScale]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '+' || e.key === '=') changeScale(SCALE_STEP);
      else if (e.key === '-' || e.key === '_') changeScale(-SCALE_STEP);
      else if (e.key === ']') changeSpeed(SPEED_STEP);
      else if (e.key === '[') changeSpeed(-SPEED_STEP);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Follow the shared pause switch (set by the admin's music button) on every screen.
  const prevMusicOff = useRef(musicOff);
  useEffect(() => {
    if (prevMusicOff.current === musicOff) return;
    prevMusicOff.current = musicOff;
    if (musicOff) {
      playlist.stop();
      festiveAudio.stop();
      setMusicPlaying(false);
    } else {
      userStoppedRef.current = false;
      void attemptMusicRef.current();
    }
  }, [musicOff]);

  const toggleMusic = () => {
    // The admin's button pauses / resumes the music on every screen; the others cannot override a pause.
    if (isAdmin) setKnobs({ musicOff: musicPlaying });
    else if (musicOff && !musicPlaying) return;
    if (musicPlaying) {
      userStoppedRef.current = true;
      festiveAudio.stop();
      playlist.stop();
      setMusicPlaying(false);
    } else {
      userStoppedRef.current = false;
      if (playlist.hasTracks()) {
        festiveAudio.stop();
        void playlist.start().then((ok) => setMusicPlaying(ok));
      } else {
        festiveAudio.start(settings.musicTrack);
        setMusicPlaying(true);
      }
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // Fullscreen may be denied inside restricted frames.
    }
  };

  // ---------- Responsive layout ----------
  const { width, height } = size;
  const vmin = Math.min(width, height);
  const lightsH = Math.round(Math.min(150, Math.max(64, height * 0.1)));
  const treesH = Math.round(Math.min(420, Math.max(120, height * 0.3)));
  const changeQr = (delta: number) => {
    const l = live.current;
    if (!l.isAdmin) return;
    l.setKnobs({ qrScale: Math.round(Math.min(2.5, Math.max(0.5, l.qr + delta)) * 20) / 20 });
    setSpeedHint(false);
    setScaleHint(false);
    setQrHint(true);
  };
  useEffect(() => {
    if (!qrHint) return;
    const t = window.setTimeout(() => setQrHint(false), 1500);
    return () => window.clearTimeout(t);
  }, [qrHint, qrLocal]);

  const changeMsg = (kind: 'font' | 'width', delta: number) => {
    const l = live.current;
    if (!l.isAdmin) return;
    const base = kind === 'font' ? l.font : l.box;
    const next = Math.round(Math.min(2, Math.max(0.5, base + delta)) * 20) / 20;
    l.setKnobs(kind === 'font' ? { messageFontScale: next } : { messageBoxScale: next });
    setSpeedHint(false);
    setScaleHint(false);
    setQrHint(false);
    setMsgHint(kind);
  };
  useEffect(() => {
    if (!msgHint) return;
    const t = window.setTimeout(() => setMsgHint(null), 1500);
    return () => window.clearTimeout(t);
  }, [msgHint, msgFontLocal, msgBoxLocal, cdSize]);

  const compact = width < 520;

  const qrSize = Math.round(Math.min(150, Math.max(78, vmin * 0.16)));
  // Admin-set zoom of the whole QR block (code, frame, logo, banner), kept small enough to fit the screen.
  const qrFootBase = christmasQrFootprint(qrSize, SHOW_LOGO);
  const qrK = Math.max(
    0.3,
    Math.min(qrLocal ?? (settings.qrScale || 1), (height * 0.85) / qrFootBase.total, (width * 0.6) / qrFootBase.w),
  );

  // Every wish plus the full decorative set drifts through the whole frame.
  // Positions are pure functions of (sticker id, wall-clock time), so every screen shows the same scene.
  const sortedWishes = useMemo(
    () =>
      [...wishes].sort(
        (a, b) =>
          (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0) || a.id.localeCompare(b.id),
      ),
    [wishes],
  );
  const crowdWishes = useMemo(
    () => (sortedWishes.length > LIVE_WISHES ? sortedWishes.slice(0, sortedWishes.length - LIVE_WISHES) : []),
    [sortedWishes],
  );
  const drifters = useMemo(() => {
    const decor = decorOrder.slice(decorBase).map((id) => makeDrifter(`decor-${id}`, id, null));
    const wishList = sortedWishes
      .slice(-LIVE_WISHES)
      .map((w) => makeDrifter(`wish-${w.id}`, w.shapeId, w));
    return [...decor, ...wishList];
  }, [sortedWishes, decorBase, decorOrder]);

  // Sticker size: the more stickers, the smaller, and never so big that the discs jam the screen.
  const stickerSize = Math.min(
    Math.min(
      Math.min(170, Math.max(12, Math.sqrt((width * height) / (drifters.length * 3.4)))) * iconScale,
      compact ? vmin * 0.3 * iconScale : Infinity,
    ),
    Math.sqrt((1.19 * width * height) / drifters.length),
  );

  // Placeholders that a landed real wish has replaced fade out and leave the physics.
  hiddenRef.current = new Set(
    decorOrder.slice(decorBase, Math.min(decorCount, landed)).map((id) => `decor-${id}`),
  );

  // The physics only cares about which stickers exist, not about their wish text / image, so a
  // re-delivered snapshot (e.g. the server timestamp arriving) must not rebuild the scene.
  const driftSig = drifters.map((d) => `${d.key}:${d.scale.toFixed(2)}`).join('|');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const physDrifters = useMemo(() => drifters, [driftSig]);

  const driftRefs = useRef<Array<HTMLDivElement | null>>([]);
  const wallRef = useRef<HTMLDivElement | null>(null);
  const rippleRef = useRef<HTMLDivElement | null>(null);
  const simRef = useRef<{ map: Map<string, number[]>; w: number; h: number; mul: number }>({
    map: new Map(),
    w: 0,
    h: 0,
    mul: 0,
  });

  // Rigid-body physics: stickers are discs that bounce off the frame, the QR card and each other.
  // The simulation uses a fixed time step counted from a shared wall-clock block, so screens of the
  // same size replay exactly the same scene (state is re-derived from the block start on load).
  useEffect(() => {
    const n = physDrifters.length;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frozen = settings.orbitSpeed === 'paused' || reduce;
    const speedMul = (settings.orbitSpeed === 'gentle' ? 1.8 : 1) * iconSpeed * (compact ? 0.5 : 1);
    const top = lightsH * 0.55;
    const sizes = physDrifters.map((d) => stickerSize * d.scale);
    const R = sizes.map((sz) => sz * 0.42);
    const M = R.map((r) => r * r);
    // Solid objects the stickers bounce off: the QR code with the company logo on top of it (bottom centre).
    const qrFoot = { w: qrFootBase.w * qrK, total: qrFootBase.total * qrK };
    const boxes: Array<{ x0: number; x1: number; y0: number; y1: number }> = [];
    if (settings.showQrCode) {
      boxes.push({
        x0: width / 2 - qrFoot.w / 2,
        x1: width / 2 + qrFoot.w / 2,
        y0: height - 12 - qrFoot.total,
        y1: height,
      });
    }

    const x = new Float64Array(n);
    const y = new Float64Array(n);
    const vx = new Float64Array(n);
    const vy = new Float64Array(n);
    const rot = new Float64Array(n);
    const w = new Float64Array(n);
    const px = new Float64Array(n);
    const py = new Float64Array(n);
    const pr = new Float64Array(n);

    // Collision feel: `bounce` is the admin's 弾み setting. Each strong hit squashes both stickers along the
    // contact normal (a damped spring brings them back), and the hardest hits send out a golden ripple.
    const bounce = Math.min(1.5, Math.max(0.5, Number(settings.stickerBounce) || 1));
    const rest = Math.min(1.2, bounce);
    const nominal = vmin * 0.035 * speedMul;
    const SQUASH_MIN = nominal * 0.35;
    const RIPPLE_MIN = nominal * 1.5;
    const sqa = new Float64Array(n);
    const sqv = new Float64Array(n);
    const sqAng = new Float64Array(n);
    const rippleAt = new Float64Array(n);
    // flat queue of hits seen this frame: cx, cy, closing speed, i, j, nx, ny
    const hits: number[] = [];

    const act = new Uint8Array(n).fill(1);
    const syncActive = () => {
      const hid = hiddenRef.current;
      if (hid.size === 0 && !act.includes(0)) return;
      for (let i = 0; i < n; i++) act[i] = hid.has(physDrifters[i].key) ? 0 : 1;
    };

    // Uniform grid so collision checks stay cheap with hundreds of stickers.
    let maxR = 1;
    for (let i = 0; i < n; i++) if (R[i] > maxR) maxR = R[i];
    const cell = maxR * 2;
    const cols = Math.max(1, Math.ceil(width / cell));
    const rows = Math.max(1, Math.ceil(height / cell));
    const head = new Int32Array(cols * rows);
    const chain = new Int32Array(n);

    const DT = 1 / 60;
    let acc = 0;

    const collide = (i: number, j: number) => {
      const dx = x[j] - x[i];
      const dy = y[j] - y[i];
      const min = R[i] + R[j];
      if (dx > min || dx < -min || dy > min || dy < -min) return;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min) return;
      const dist = Math.sqrt(d2) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;
      const sep = min - dist;
      const mi = M[i];
      const mj = M[j];
      x[i] -= nx * sep * (mj / (mi + mj));
      y[i] -= ny * sep * (mj / (mi + mj));
      x[j] += nx * sep * (mi / (mi + mj));
      y[j] += ny * sep * (mi / (mi + mj));
      const rvx = vx[i] - vx[j];
      const rvy = vy[i] - vy[j];
      const vn = rvx * nx + rvy * ny;
      if (vn > 0) {
        const J = ((1 + rest) * vn) / (1 / mi + 1 / mj);
        vx[i] -= (J / mi) * nx;
        vy[i] -= (J / mi) * ny;
        vx[j] += (J / mj) * nx;
        vy[j] += (J / mj) * ny;
        const vt = rvx * -ny + rvy * nx;
        w[i] = Math.max(-140, Math.min(140, w[i] + vt * 0.12 * bounce));
        w[j] = Math.max(-140, Math.min(140, w[j] + vt * 0.12 * bounce));
        if (vn > SQUASH_MIN && hits.length < 280) {
          hits.push(x[i] + nx * R[i], y[i] + ny * R[i], vn, i, j, nx, ny);
        }
      }
    };

    const step = () => {
      for (let i = 0; i < n; i++) {
        if (!act[i]) continue;
        px[i] = x[i];
        py[i] = y[i];
        pr[i] = rot[i];
        x[i] += vx[i] * DT;
        y[i] += vy[i] * DT;
        rot[i] += w[i] * DT;
        w[i] += (-rot[i] * 1.4 - w[i] * 1.6) * DT;
        if (rest < 0.999 || rest > 1.001) {
          // keep the drift lively: lossy hits must not stall the wall, springy ones must not run away
          const sp2 = vx[i] * vx[i] + vy[i] * vy[i];
          if (sp2 < nominal * nominal * 0.2) {
            vx[i] *= 1.03;
            vy[i] *= 1.03;
          } else if (sp2 > nominal * nominal * 4.84) {
            vx[i] *= 0.97;
            vy[i] *= 0.97;
          }
        }
        const r = R[i];
        if (x[i] < r) {
          x[i] = r;
          vx[i] = Math.abs(vx[i]);
        } else if (x[i] > width - r) {
          x[i] = Math.max(r, width - r);
          vx[i] = -Math.abs(vx[i]);
        }
        if (y[i] < top + r) {
          y[i] = top + r;
          vy[i] = Math.abs(vy[i]);
        } else if (y[i] > height - r) {
          y[i] = Math.max(top + r, height - r);
          vy[i] = -Math.abs(vy[i]);
        }
        for (const box of boxes) {
          const cx = Math.min(Math.max(x[i], box.x0), box.x1);
          const cy = Math.min(Math.max(y[i], box.y0), box.y1);
          const dx = x[i] - cx;
          const dy = y[i] - cy;
          const d2 = dx * dx + dy * dy;
          if (d2 < r * r) {
            if (d2 > 1e-6) {
              const d = Math.sqrt(d2);
              const nx = dx / d;
              const ny = dy / d;
              x[i] = cx + nx * r;
              y[i] = cy + ny * r;
              const vn = vx[i] * nx + vy[i] * ny;
              if (vn < 0) {
                vx[i] -= 2 * vn * nx;
                vy[i] -= 2 * vn * ny;
              }
            } else if (box.y0 < height / 2) {
              // centre swallowed by the top object: push it down
              y[i] = box.y1 + r;
              vy[i] = Math.abs(vy[i]);
            } else {
              y[i] = box.y0 - r;
              vy[i] = -Math.abs(vy[i]);
            }
          }
        }
      }
      head.fill(-1);
      for (let i = 0; i < n; i++) {
        if (!act[i]) continue;
        const c = Math.min(rows - 1, Math.max(0, Math.floor(y[i] / cell))) * cols + Math.min(cols - 1, Math.max(0, Math.floor(x[i] / cell)));
        chain[i] = head[c];
        head[c] = i;
      }
      for (let i = 0; i < n; i++) {
        if (!act[i]) continue;
        const cx = Math.min(cols - 1, Math.max(0, Math.floor(x[i] / cell)));
        const cy = Math.min(rows - 1, Math.max(0, Math.floor(y[i] / cell)));
        for (let gy = Math.max(0, cy - 1); gy <= Math.min(rows - 1, cy + 1); gy++) {
          for (let gx = Math.max(0, cx - 1); gx <= Math.min(cols - 1, cx + 1); gx++) {
            for (let j = head[gy * cols + gx]; j >= 0; j = chain[j]) {
              if (j > i) collide(i, j);
            }
          }
        }
      }
    };

    // The simulation runs continuously: state lives in simRef, so adding/removing a sticker or resizing
    // never rebuilds the scene — existing stickers simply keep moving from where they are.
    const store = simRef.current;
    const setup = () => {
      const sx = store.w ? width / store.w : 1;
      const sy = store.h ? height / store.h : 1;
      const mulRatio = store.mul ? speedMul / store.mul : 1;
      const placed = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const st = store.map.get(physDrifters[i].key);
        if (!st) continue;
        x[i] = Math.min(Math.max(R[i], st[0] * sx), Math.max(R[i], width - R[i]));
        y[i] = Math.min(Math.max(top + R[i], st[1] * sy), Math.max(top + R[i], height - R[i]));
        vx[i] = st[2] * mulRatio;
        vy[i] = st[3] * mulRatio;
        rot[i] = st[4];
        w[i] = st[5];
        placed[i] = 1;
      }
      for (let i = 0; i < n; i++) {
        if (placed[i]) continue;
        let tries = 0;
        for (;;) {
          x[i] = R[i] + Math.random() * Math.max(1, width - 2 * R[i]);
          y[i] = top + R[i] + Math.random() * Math.max(1, height - top - 2 * R[i]);
          let ok = true;
          for (let j = 0; j < n && ok; j++) {
            if (placed[j] && Math.hypot(x[i] - x[j], y[i] - y[j]) < (R[i] + R[j]) * 1.05) ok = false;
          }
          for (const box of boxes) {
            if (!ok) break;
            const cx = Math.min(Math.max(x[i], box.x0), box.x1);
            const cy = Math.min(Math.max(y[i], box.y0), box.y1);
            if (Math.hypot(x[i] - cx, y[i] - cy) < R[i] * 1.05) ok = false;
          }
          if (ok || ++tries > 60) break;
        }
        const ang = Math.random() * Math.PI * 2;
        const spd = (vmin * 0.022 + Math.random() * vmin * 0.026) * speedMul;
        vx[i] = Math.cos(ang) * spd;
        vy[i] = Math.sin(ang) * spd;
        rot[i] = (Math.random() - 0.5) * 24;
        w[i] = (Math.random() - 0.5) * 14;
        placed[i] = 1;
      }
      for (let i = 0; i < n; i++) {
        px[i] = x[i];
        py[i] = y[i];
        pr[i] = rot[i];
      }
      syncActive();
    };

    // While a new wish is in the spotlight the icons are shoved out of its rectangle (mostly sideways).
    // This is a render-time offset only, so the shared deterministic simulation is untouched.
    let pushCur = 0;
    let lastRect: PushRect | null = null;
    const pushOffset = (i: number, cx: number, cy: number): [number, number] => {
      if (pushCur < 0.001 || !lastRect) return [0, 0];
      const hw = lastRect.hw + R[i];
      const hh = lastRect.hh + R[i];
      const dx = cx - lastRect.cx;
      const dy = cy - lastRect.cy;
      if (Math.abs(dx) >= hw || Math.abs(dy) >= hh) return [0, 0];
      const options: Array<[number, number, number]> = [
        [hw - dx, hw - dx, 0],
        [hw + dx, -(hw + dx), 0],
        [(hh - dy) * 1.7, 0, hh - dy],
        [(hh + dy) * 1.7, 0, -(hh + dy)],
      ];
      let best = options[0];
      let bestScore = Infinity;
      for (const o of options) {
        const nx = cx + o[1];
        const ny = cy + o[2];
        const inside = nx >= R[i] && nx <= width - R[i] && ny >= top + R[i] && ny <= height - R[i];
        const score = o[0] + (inside ? 0 : 1e6);
        if (score < bestScore) {
          bestScore = score;
          best = o;
        }
      }
      let mx = best[1] * pushCur;
      let my = best[2] * pushCur;
      mx = Math.min(width - R[i], Math.max(R[i], cx + mx)) - cx;
      my = Math.min(height - R[i], Math.max(top + R[i], cy + my)) - cy;
      return [mx, my];
    };

    let lastDrawT = performance.now();
    const draw = (alpha: number) => {
      const nowMs = performance.now();
      const dtS = Math.min(0.05, (nowMs - lastDrawT) / 1000);
      lastDrawT = nowMs;
      // Gentle render-only sway (±SWAY_DEG), each icon with its own phase and speed.
      const SWAY_DEG = 5;
      const tSec = performance.now() / 1000;
      for (let i = 0; i < n; i++) {
        const el = driftRefs.current[i];
        if (!el) continue;
        let cx = px[i] + (x[i] - px[i]) * alpha;
        let cy = py[i] + (y[i] - py[i]) * alpha;
        if (pushCur >= 0.001) {
          const [ox, oy] = pushOffset(i, cx, cy);
          cx += ox;
          cy += oy;
        }
        const sway = Math.sin(tSec * (1.1 + (i % 7) * 0.13) + i * 1.7) * SWAY_DEG;
        const a = pr[i] + (rot[i] - pr[i]) * alpha + sway;
        let tail = `rotate(${a.toFixed(2)}deg)`;
        if (sqa[i] !== 0 || sqv[i] !== 0) {
          // damped spring: squashed along the contact normal, overshoots into a stretch, then settles
          sqv[i] += (-170 * sqa[i] - 13 * sqv[i]) * dtS;
          sqa[i] += sqv[i] * dtS;
          if (Math.abs(sqa[i]) < 0.004 && Math.abs(sqv[i]) < 0.02) {
            sqa[i] = 0;
            sqv[i] = 0;
          } else {
            const s = sqa[i];
            tail = `rotate(${sqAng[i].toFixed(1)}deg) scale(${(1 - 0.3 * s).toFixed(3)}, ${(1 + 0.2 * s).toFixed(3)}) rotate(${(a - sqAng[i]).toFixed(2)}deg)`;
          }
        }
        el.style.transform = `translate3d(${(cx - sizes[i] / 2).toFixed(1)}px, ${(cy - sizes[i] / 2).toFixed(1)}px, 0) ${tail}`;
      }
    };

    placeRef.current = (key, tx, ty) => {
      const i = physDrifters.findIndex((d) => d.key === key);
      if (i < 0) return;
      x[i] = px[i] = Math.min(width - R[i], Math.max(R[i], tx));
      y[i] = py[i] = Math.min(height - R[i], Math.max(top + R[i], ty));
      pr[i] = rot[i];
      // Anything sitting where the sticker lands is shoved clear so nothing overlaps on arrival.
      for (let j = 0; j < n; j++) {
        if (j === i || !act[j]) continue;
        let dx = x[j] - x[i];
        let dy = y[j] - y[i];
        const min = (R[i] + R[j]) * 1.04;
        let dist = Math.hypot(dx, dy);
        if (dist >= min) continue;
        if (dist < 0.001) {
          dx = 1;
          dy = 0;
          dist = 1;
        }
        const nx = dx / dist;
        const ny = dy / dist;
        x[j] = px[j] = Math.min(width - R[j], Math.max(R[j], x[i] + nx * min));
        y[j] = py[j] = Math.min(height - R[j], Math.max(top + R[j], y[i] + ny * min));
        const sp = Math.hypot(vx[j], vy[j]) || 1;
        vx[j] = nx * sp;
        vy[j] = ny * sp;
      }
      draw(1);
    };

    // Golden ripple pool (a handful of reusable rings, animated with WAAPI, so a collision costs no React render).
    const layer = rippleRef.current;
    const pool: HTMLDivElement[] = [];
    let poolAt = 0;
    const spawnRipple = (cx: number, cy: number, size: number) => {
      if (!layer || reduce) return;
      let el = pool[poolAt];
      if (!el) {
        el = document.createElement('div');
        el.style.cssText =
          'position:absolute;border-radius:9999px;pointer-events:none;opacity:0;border:4px solid #ffd45a;' +
          'box-shadow:0 0 22px 6px rgba(255,212,90,0.95), inset 0 0 14px 2px rgba(255,236,170,0.75);will-change:transform,opacity;';
        layer.appendChild(el);
        pool[poolAt] = el;
      }
      poolAt = (poolAt + 1) % 14;
      el.style.left = `${cx}px`;
      el.style.top = `${cy}px`;
      el.style.width = el.style.height = `${size}px`;
      el.getAnimations().forEach((a) => a.cancel());
      el.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 1 },
          { transform: 'translate(-50%, -50%) scale(1.9)', opacity: 0 },
        ],
        { duration: 800, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)' },
      );
    };

    setup();
    draw(1);
    const save = () => {
      store.map = new Map();
      for (let i = 0; i < n; i++) {
        store.map.set(physDrifters[i].key, [x[i], y[i], vx[i], vy[i], rot[i], w[i]]);
      }
      store.w = width;
      store.h = height;
      store.mul = speedMul;
    };
    if (frozen) return save;

    let raf = 0;
    let lastFrame = performance.now();
    const frame = () => {
      const perf = performance.now();
      const frameDt = Math.min(0.1, (perf - lastFrame) / 1000);
      lastFrame = perf;
      syncActive();
      const rect = pushRectRef.current;
      if (rect) lastRect = rect;
      pushCur += ((rect ? 1 : 0) - pushCur) * (1 - Math.exp(-frameDt * (rect ? 5 : 3.2)));
      // Fixed steps from accumulated frame time; a long stall (hidden tab) just resumes, no jump.
      acc += frameDt;
      let steps = 0;
      while (acc >= DT && steps < 4) {
        step();
        acc -= DT;
        steps++;
      }
      if (acc >= DT) acc = 0;
      if (hits.length) {
        const nowMs = performance.now();
        for (let k = 0; k < hits.length; k += 7) {
          const cx = hits[k];
          const cy = hits[k + 1];
          const vn = hits[k + 2];
          const i = hits[k + 3];
          const j = hits[k + 4];
          const amp = Math.min(1, vn / (nominal * 3)) * Math.min(1.2, bounce);
          const ang = (Math.atan2(hits[k + 6], hits[k + 5]) * 180) / Math.PI;
          if (amp > sqa[i]) {
            sqa[i] = amp;
            sqv[i] = 0;
            sqAng[i] = ang;
          }
          if (amp > sqa[j]) {
            sqa[j] = amp;
            sqv[j] = 0;
            sqAng[j] = ang;
          }
          if (vn >= RIPPLE_MIN && nowMs - rippleAt[i] > 450 && nowMs - rippleAt[j] > 450) {
            rippleAt[i] = rippleAt[j] = nowMs;
            spawnRipple(cx, cy, (R[i] + R[j]) * 1.15);
          }
        }
        hits.length = 0;
      }
      draw(acc / DT);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      save();
    };
  }, [physDrifters, stickerSize, width, height, lightsH, vmin, qrSize, qrK, settings.orbitSpeed, settings.showQrCode, settings.stickerBounce, iconSpeed, compact]);

  const landscape = width / height > 1.15;
  // Room kept free at the bottom for the QR block, and at the sides for the open ranking drawer,
  // so a wish shown in the middle never hides (or sits under) a code that people want to scan.
  const qrReserve = settings.showQrCode ? Math.min(height * 0.4, qrFootBase.total * qrK + 24) : 0;
  const rankReserve = SHOW_RANKING && !compact && width >= 760 && rankOpen ? Math.round(Math.min(310, Math.max(200, width * 0.2))) + 24 : 0;
  const usableW = width - 2 * rankReserve;
  const msgScale = msgFontLocal ?? (settings.messageFontScale || 1);
  const boxScale = msgBoxLocal ?? (settings.messageBoxScale || 1);
  const msgLines = Math.max(1, Math.min(5, Math.round(settings.messageLines || 2)));
  const featuredStickerH = Math.max(
    80,
    Math.min(
      landscape ? Math.min(height * 0.62, usableW * 0.34) : Math.min(height * 0.36, usableW * 0.78),
      height - lightsH - qrReserve - (landscape ? 70 : 280),
    ),
  );
  const cardW = Math.min(
    landscape ? usableW * 0.94 - featuredStickerH - width * 0.03 : usableW * 0.96,
    (landscape ? Math.min(usableW * 0.46, 760) : Math.min(usableW * 0.9, 640)) * boxScale,
  );

  // Layout of a freshly sent wish: sticker over a message card, centred in the space above the QR.
  const burstCardW = Math.min(usableW * 0.96, Math.min(usableW * 0.88, 640) * boxScale);
  const burstPad = Math.max(14, vmin * 0.032);
  const burstMsgStyle = featured ? wishMessageStyle(featured.wish.message, vmin) : { fontSize: 18 };
  const burstFont = (Number(burstMsgStyle.fontSize) || 18) * msgScale;
  const burstLines = featured
    ? featured.wish.message
        .split('\n')
        .reduce((n, line) => n + Math.max(1, Math.ceil(line.length / Math.max(6, (burstCardW - 2 * burstPad) / (burstFont * 0.95)))), 0)
    : 1;
  const burstBoxH = Math.max(Math.max(86, vmin * 0.16), Math.min(msgLines, burstLines) * burstFont * 1.25 + 2 * burstPad);
  const burstRegionTop = lightsH + 8;
  const burstRegionBottom = height - qrReserve - 8;
  const burstStickerH = Math.max(
    60,
    Math.min(height * 0.34, usableW * 0.5, 460, burstRegionBottom - burstRegionTop - 46 - burstBoxH),
  );
  const burstTotalH = burstStickerH + 46 + burstBoxH;
  const burstCy = qrReserve
    ? Math.max(burstTotalH / 2 + burstRegionTop, (burstRegionTop + burstRegionBottom) / 2)
    : Math.min(height * 0.48, Math.max(burstTotalH / 2 + lightsH * 0.5, height * 0.4));
  burstCenterRef.current = { x: width / 2, y: burstCy - burstTotalH / 2 + burstStickerH / 2 };
  pushRectRef.current =
    featured?.burst
      ? {
          cx: width / 2,
          cy: burstCy,
          hw: Math.max(burstCardW, burstStickerH) / 2 + 10,
          hh: burstTotalH / 2 + 8,
        }
      : null;

  return (
    <div
      ref={stageRef}
      className="fixed inset-0 overflow-hidden select-none"
      style={{
        background: bgGradient(palette, '50% 35%'),
        color: palette.onBg,
      }}
    >
      <WashiBackdrop />
      <WaveBand height={Math.round(treesH * 0.62)} width={width} />
      <Snowflakes intensity={settings.snowIntensity} width={width} light={palette.isLight} extra={Math.min(40, Math.floor(wishes.length / 2))} />

      {/* Older wishes (beyond the live stickers), painted once */}
      {crowdWishes.length > 0 && (
        <CrowdLayer wishes={crowdWishes} customIcons={customIcons} width={width} height={height} dim={Boolean(featured?.burst)} />
      )}

      {/* Sticker wall */}
      <div
        ref={wallRef}
        className="absolute inset-0"
        style={{
          transition: 'opacity 300ms, filter 800ms',
          // at the stroke of midnight every ema / sticker lights up for a moment
          filter: celebrate ? 'drop-shadow(0 0 14px rgba(255,214,120,0.95)) brightness(1.15)' : undefined,
        }}
      >
        {drifters.map((d, i) => {
          const wish = d.wish;
          const dim = wish && featured?.wish.id === wish.id;
          const s = stickerSize * d.scale;
          return (
            <div
              key={d.key}
              ref={(el) => {
                driftRefs.current[i] = el;
              }}
              className="absolute left-0 top-0 will-change-transform"
              style={{
                width: s,
                height: s,
                transition: 'opacity 500ms',
                opacity: hiddenRef.current.has(d.key) ? 0 : dim ? (featured?.burst ? 0 : 0.15) : 1,
              }}
            >
              <div
                className="relative w-full h-full cursor-pointer"
                onClick={(e) => {
                  e.currentTarget.animate(
                    [
                      { transform: 'scale(1) rotate(0deg)' },
                      { transform: 'scale(1.4) rotate(-16deg)', offset: 0.28 },
                      { transform: 'scale(0.9) rotate(190deg)', offset: 0.65 },
                      { transform: 'scale(1) rotate(360deg)' },
                    ],
                    { duration: 750, easing: 'ease-out' },
                  );
                  if (!userStoppedRef.current) ting();
                  if (wish) show(wish, false);
                }}
                style={{
                  animation: wish && landedIds.has(wish.id) ? 'stage-pop 900ms ease-out both' : undefined,
                }}
              >
                {wish && (
                  <div
                    className="absolute pointer-events-none"
                    style={{
                      inset: '-18%',
                      background:
                        'radial-gradient(circle, rgba(255,236,170,0.55) 0%, rgba(255,236,170,0.22) 45%, rgba(255,236,170,0) 70%)',
                    }}
                  />
                )}
                <WishGraphic
                  wish={wish}
                  shapeId={d.shapeId}
                  customIcons={customIcons}
                  className="relative w-full h-full"
                />
              </div>
            </div>
          );
        })}
        <div ref={rippleRef} className="absolute inset-0 pointer-events-none" style={{ zIndex: 4 }} aria-hidden="true" />
      </div>

      <LanternRow height={lightsH} width={width} scale={settings.lanternScale ?? 1} speed={settings.lanternSpeed ?? 1} />

      {ny.enabled && <NewYearCountdown top={lightsH * 0.62} compact={compact} small={SHOW_LOGO} fontSize={cdSize} ms={ny.ms} started={ny.started} over={ny.over} />}

      {milestone && (
        <div key={milestone.key} className="absolute inset-0 z-[25] overflow-hidden pointer-events-none">
          <CelebrationCanvas effect="fireworks" />
          <div className="absolute inset-x-0 flex justify-center" style={{ top: '30%' }}>
            <div
              className="px-8 py-4 rounded-3xl text-center font-bold"
              style={{
                background: 'rgba(60,10,16,0.78)',
                color: '#ffe27a',
                fontSize: Math.max(20, vmin * 0.055),
                animation: 'stage-text-in 700ms ease-out both',
                boxShadow: '0 10px 40px rgba(0,0,0,0.35)',
              }}
            >
              🎉 {milestone.n}件のメッセージが届きました! 🎉
            </div>
          </div>
        </div>
      )}

      {celebrate && (
        <div className="absolute inset-0 z-[35] overflow-hidden pointer-events-none">
          <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(60,10,16,0.62) 0%, rgba(60,10,16,0) 75%)' }} />
          <CelebrationCanvas effect="both" />
          <div className="absolute inset-x-0 flex justify-center" style={{ top: '30%' }}>
            <div
              className="ny-brush text-center"
              style={{
                color: '#ffe9a8',
                fontSize: Math.max(40, vmin * 0.13),
                lineHeight: 1.15,
                textShadow: '0 0 30px rgba(255,214,120,0.95), 0 4px 18px rgba(0,0,0,0.55)',
                animation: 'stage-text-in 1100ms ease-out both',
              }}
            >
              あけましておめでとう
              <br />
              ございます
              <div style={{ fontSize: '0.38em', marginTop: '0.3em' }}>🎍 謹賀新年 2027 🎍</div>
            </div>
          </div>
        </div>
      )}


      {/* Left: Top 10 most-liked wishes (hidden on phones, where there is no room) */}
      {SHOW_RANKING && !compact && width >= 760 && (
        <RankingPanel
          open={rankOpen}
          onToggle={() => setRankOpen((v) => !v)}
          voteUrl={voteUrl}
          raised={Boolean(featured)}
          wishes={topList}
          top={lightsH + 8}
          width={width}
          height={height}
          vmin={vmin}
          renderIcon={(w) => (
            <WishGraphic wish={w} shapeId={w.shapeId} customIcons={customIcons} className="w-full h-full" />
          )}
        />
      )}

      {/* QR code: bottom centre, dressed for the new year (the code itself stays on a plain white card) */}
      {settings.showQrCode && (
        <div
          className="absolute left-1/2 -translate-x-1/2"
          style={{
            bottom: 12,
            transform: `scale(${qrK})`,
            transformOrigin: '50% 100%',
            // above the wish overlay (z-30) so it stays sharp and scannable while a wish is shown
            zIndex: featured ? 32 : 20,
            filter: featured ? 'drop-shadow(0 0 14px rgba(255,224,130,0.85))' : undefined,
            transition: 'filter 0.4s',
          }}
        >
          <ChristmasQr value={submitUrl} size={qrSize} logo={SHOW_LOGO} light={palette.isLight} caption="QRコードで願い事を送ろう" />
        </div>
      )}

      {/* Freshly sent wish: zooms up in the centre with fireworks / snow while the icons make room */}
      <AnimatePresence>
        {featured?.burst && (
          <motion.div
            key={`burst-${featured.nonce}`}
            className="absolute inset-0 z-30 overflow-hidden cursor-pointer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            onClick={endFeatured}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(ellipse at 50% ${(burstCy / height) * 100}%, rgba(${palette.scrim},${palette.isLight ? 0.7 : 0.55}) 0%, rgba(${palette.scrim},${palette.isLight ? 0.25 : 0.18}) 55%, rgba(${palette.scrim},0) 80%)`,
              }}
            />
            {SHOW_BURST_FIREWORKS_SNOW && <CelebrationCanvas effect={featured.effect} />}
            {/* Gift box: springy zoom-in, shake, then the lid pops and confetti bursts out */}
            <div
              className="absolute left-0 right-0"
              style={{ top: burstCy - burstTotalH / 2 + burstStickerH / 2 - burstStickerH * 0.5 }}
            >
              <GiftBurst size={burstStickerH} kind={featured.wish.kind} />
            </div>
            <div className="absolute left-0 right-0 flex justify-center" style={{ top: burstCy - burstTotalH / 2 }}>
              <motion.div
                className="flex flex-col items-center"
                style={{ width: burstCardW }}
                // The gift box opens first; the sticker + wish pop out of it once it bursts.
                initial={{ scale: 0.15, y: 40, opacity: 0 }}
                animate={{ scale: 1, y: 0, rotate: 0, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0, transition: { duration: 0.35 } }}
                transition={{
                  delay: GIFT_REVEAL_S,
                  opacity: { delay: GIFT_REVEAL_S, duration: 0.15 },
                  type: 'spring',
                  stiffness: 150,
                  damping: 9,
                  mass: 0.9,
                }}
              >
                <div className="relative shrink-0" style={{ height: burstStickerH, width: burstStickerH }}>
                  <StarSparkles size={burstStickerH} delay={GIFT_REVEAL_S + 0.2} />
                  {isDawn(featured.wish) && <SunriseGlow size={burstStickerH} />}
                  <WishBadges wish={featured.wish} size={burstStickerH} dawn={isDawn(featured.wish)} />
                  {/* halo flares up as the wish bursts out of the gift, then settles */}
                  <motion.div
                    className="absolute pointer-events-none"
                    style={{
                      inset: '-22%',
                      background:
                        'radial-gradient(circle, rgba(255,236,170,0.65) 0%, rgba(255,236,170,0.25) 45%, rgba(255,236,170,0) 70%)',
                    }}
                    initial={{ scale: 1.9, opacity: 1 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: GIFT_REVEAL_S, duration: 1.1, ease: 'easeOut' }}
                  />
                  <div
                    className="relative w-full h-full"
                    style={
                      {
                        '--bob': '-8px',
                        animation: 'stage-float 4s ease-in-out infinite',
                      } as React.CSSProperties
                    }
                  >
                    <WishGraphic
                      wish={featured.wish}
                      shapeId={featured.wish.shapeId}
                      customIcons={customIcons}
                      className="w-full h-full"
                    />
                  </div>
                </div>
                <Byline wish={featured.wish} fontSize={Math.max(13, Math.min(26, vmin * 0.034))} className="mt-2" />
                <FramedCard
                  frame={featured.wish.frame}
                  radius={Math.max(22, vmin * 0.05)}
                  cornerSize={Math.max(22, vmin * 0.045)}
                  fx
                  fxDelay={GIFT_REVEAL_S + 0.1}
                  className="flex w-full items-center justify-center text-center text-white break-words"
                  style={{
                    padding: burstPad,
                    minHeight: Math.max(86, vmin * 0.16),
                    // filter (not boxShadow) so the frame's own glow (snow / star) is kept
                    filter: 'drop-shadow(0 10px 24px rgba(0,0,0,0.35))',
                  }}
                >
                  <FitMessage
                    text={featured.wish.message}
                    fontSize={burstFont}
                    lines={msgLines}
                    className={featured.wish.message.length > 100 ? '' : 'ny-msg'}
                  />
                </FramedCard>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Regular rotation: one random wish every 10 seconds */}
      <AnimatePresence>
        {featured && !featured.burst && (
          <motion.div
            key={`spot-${featured.nonce}`}
            className="absolute inset-0 z-30 flex items-center justify-center p-4 cursor-pointer"
            style={{ paddingBottom: qrReserve + 16, paddingTop: lightsH, background: `rgba(${palette.scrim},${palette.isLight ? 0.7 : 0.62})`, backdropFilter: 'blur(2px)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            onClick={endFeatured}
          >
            <motion.div
              className={`flex items-center justify-center ${landscape ? 'flex-row gap-[3vw]' : 'flex-col gap-4'}`}
              initial={{ scale: 0.6, y: 40, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.7, y: 30, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 160, damping: 16 }}
            >
              <div style={{ height: featuredStickerH, width: featuredStickerH }} className="relative shrink-0">
                <StarSparkles size={featuredStickerH} delay={0.3} />
                {isDawn(featured.wish) && <SunriseGlow size={featuredStickerH} />}
                <WishBadges wish={featured.wish} size={featuredStickerH} dawn={isDawn(featured.wish)} />
                <div
                  className="w-full h-full"
                  style={
                    {
                      '--bob': '-10px',
                      animation: 'stage-float 5s ease-in-out infinite',
                    } as React.CSSProperties
                  }
                >
                  <WishGraphic
                    wish={featured.wish}
                    shapeId={featured.wish.shapeId}
                    customIcons={customIcons}
                    className="w-full h-full"
                  />
                </div>
              </div>

              <div style={{ width: cardW }} className="flex flex-col">
                <Byline wish={featured.wish} fontSize={Math.max(13, Math.min(26, vmin * 0.034))} className="mb-1" />
                <FramedCard
                  frame={featured.wish.frame}
                  radius={Math.max(22, vmin * 0.05)}
                  cornerSize={Math.max(22, vmin * 0.045)}
                  fx
                  fxDelay={0.25}
                  className="flex items-center justify-center text-center text-white break-words"
                  style={{
                    padding: Math.max(16, vmin * 0.04),
                    minHeight: Math.max(110, vmin * 0.22),
                  }}
                >
                  <FitMessage
                    text={featured.wish.message}
                    fontSize={(Number(wishMessageStyle(featured.wish.message, vmin).fontSize) || 18) * msgScale}
                    lines={msgLines}
                    className={featured.wish.message.length > 100 ? '' : 'ny-msg'}
                  />
                </FramedCard>
                <HeartCount wish={featured.wish} vmin={vmin} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {(scaleHint || speedHint || qrHint || msgHint) && (
        <div className="absolute left-1/2 top-[14%] -translate-x-1/2 z-40 px-4 py-1.5 rounded-full bg-black/55 text-white text-sm font-medium pointer-events-none" style={{ color: '#fff' }}>
          {msgHint
            ? msgHint === 'count'
              ? `カウントダウンの文字サイズ: ${cdSize}px`
              : msgHint === 'font'
              ? `メッセージの文字サイズ: ${Math.round(msgScale * 100)}%`
              : `メッセージ枠の幅: ${Math.round(boxScale * 100)}%`
            : qrHint
            ? `QRコードのサイズ: ${Math.round(qrK * 100)}%`
            : speedHint
            ? `動きの速さ: ${Math.round(iconSpeed * 100)}%`
            : `アイコンのサイズ: ${Math.round(iconScale * 100)}%`}
        </div>
      )}

      {/* Quiet corner controls */}
      <div
        className={`absolute z-40 flex items-center gap-1.5 opacity-30 hover:opacity-100 focus-within:opacity-100 transition-opacity ${compact ? 'right-2 bottom-2 flex-col' : 'right-3 top-3'}`}
      >
        {isAdmin && (
          <>
        <ControlButton label="ゆっくり (キー [)" onClick={() => changeSpeed(-SPEED_STEP)}>
          <Turtle className="w-4 h-4" />
        </ControlButton>
        <ControlButton label="はやく (キー ])" onClick={() => changeSpeed(SPEED_STEP)}>
          <Rabbit className="w-4 h-4" />
        </ControlButton>
        <ControlButton label="アイコンを小さく (キー -)" onClick={() => changeScale(-SCALE_STEP)}>
          <Minus className="w-4 h-4" />
        </ControlButton>
        <ControlButton label="アイコンを大きく (キー +)" onClick={() => changeScale(SCALE_STEP)}>
          <Plus className="w-4 h-4" />
        </ControlButton>
        {settings.showQrCode && (
          <>
            <ControlButton label="QRコードを小さく" onClick={() => changeQr(-0.1)}>
              <ZoomOut className="w-4 h-4" />
            </ControlButton>
            <ControlButton label="QRコードを大きく" onClick={() => changeQr(0.1)}>
              <ZoomIn className="w-4 h-4" />
            </ControlButton>
          </>
        )}
        <ControlButton label="メッセージの文字を小さく" onClick={() => changeMsg('font', -0.1)}>
          <span className="text-[11px] font-bold leading-none">A-</span>
        </ControlButton>
        <ControlButton label="メッセージの文字を大きく" onClick={() => changeMsg('font', 0.1)}>
          <span className="text-[13px] font-bold leading-none">A+</span>
        </ControlButton>
        <ControlButton label="メッセージ枠を狭く" onClick={() => changeMsg('width', -0.1)}>
          <span className="text-[11px] font-bold leading-none">↔-</span>
        </ControlButton>
        <ControlButton label="メッセージ枠を広く" onClick={() => changeMsg('width', 0.1)}>
          <span className="text-[11px] font-bold leading-none">↔+</span>
        </ControlButton>
        <ControlButton label="カウントダウンの文字を小さく" onClick={() => changeCd(-2)}>
          <span className="text-[10px] font-bold leading-none">⏱-</span>
        </ControlButton>
        <ControlButton label="カウントダウンの文字を大きく" onClick={() => changeCd(2)}>
          <span className="text-[10px] font-bold leading-none">⏱+</span>
        </ControlButton>
          </>
        )}
        <ControlButton label={musicPlaying ? '音楽オフ' : '音楽オン'} onClick={toggleMusic}>
          {musicPlaying ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </ControlButton>
        <ControlButton label="全画面" onClick={toggleFullscreen}>
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </ControlButton>
        <ControlButton label="メッセージ送信ページ" onClick={() => onNavigateMode('submit')}>
          <QrCode className="w-4 h-4" />
        </ControlButton>
        {showLogin && (
          <ControlButton label="ログイン" onClick={() => onNavigateMode('admin')}>
            <LogIn className="w-4 h-4" />
          </ControlButton>
        )}
        {canManage && (
          <ControlButton label="管理" onClick={() => onNavigateMode('admin')}>
            <Settings className="w-4 h-4" />
          </ControlButton>
        )}
        {account && (
          <div ref={accountRef} className="relative">
            <ControlButton label="ユーザー" onClick={() => setAccountOpen((v) => !v)}>
              <UserRound className="w-4 h-4" />
            </ControlButton>
            {accountOpen && (
              <div
                className={`absolute right-0 w-56 rounded-2xl p-3 text-white shadow-xl ${compact ? 'bottom-full mb-2' : 'top-full mt-2'}`}
                style={{ background: 'rgba(12,24,16,0.92)', border: '1px solid rgba(255,255,255,0.22)', backdropFilter: 'blur(6px)', color: '#fff' }}
                role="menu"
              >
                <div className="text-[11px] text-white/60">ログイン中</div>
                <div className="text-sm font-semibold break-all leading-snug mt-0.5">{account.name}</div>
                {account.email && account.email !== account.name && (
                  <div className="text-[11px] text-white/60 break-all mt-0.5">{account.email}</div>
                )}
                {account.role && (
                  <span
                    className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold"
                    style={{ background: account.role === 'admin' ? '#fde68a' : '#7dd3fc', color: '#0f172a' }}
                  >
                    {account.role === 'admin' ? 'ADMIN' : 'MANAGER'}
                  </span>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountOpen(false);
                    void onSignOut?.();
                  }}
                  className="mt-2.5 w-full min-h-[38px] rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{ background: 'rgba(255,255,255,0.16)', color: '#fff' }}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  ログアウト
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ControlButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-black/35 text-white hover:bg-black/55 cursor-pointer backdrop-blur-sm"
      style={{ color: '#fff' }}
    >
      {children}
    </button>
  );
}
