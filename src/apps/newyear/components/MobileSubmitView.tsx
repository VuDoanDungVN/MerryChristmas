import { Confetti } from './Confetti';
import { bgGradient, useStageTheme } from '../lib/stageTheme';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Download, CheckCircle2, ChevronLeft, ChevronRight, Eraser, Paintbrush, Send, Shuffle, Undo2 } from 'lucide-react';
import { submitGuestWish } from '../hooks/useEventData';
import {
  buildAllShapeOptions,
  ChristmasShapeGraphic,
  sanitizeSvgMarkup,
  stickerSrc,
} from '../lib/christmasIcons';
import { VALIDATION_LIMITS, type CustomIcon, type FortuneId, type ShapeOption, type StageSettings, type WishKind } from '../types/christmas';
import { MirrorStrip, Snowflakes } from './StageBackdrop';
import { WashiBackdrop, WaveBand } from './WashiBackdrop';
import { LanternRow } from './LanternRow';
import { FramedCard } from './FramedCard';
import { StarSparkles } from './StarSparkles';
import { makeKeepsake } from '../lib/keepsake';
import {
  drawFortune,
  ENTRANCES,
  firstKanji,
  FORTUNES,
  FRAMES,
  KANJI_CHOICES,
  MESSAGE_WHITESPACE,
  normalizeMessage,
  WISH_KINDS,
  type Entrance,
  type FrameId,
} from '../lib/wishStyle';

interface MobileSubmitViewProps {
  settings: StageSettings;
  customIcons: CustomIcon[];
}

// Guests only ever see this page: no link to the main screen or the admin page.

const BRUSH_COLORS = ['#FFFFFF', '#E5493B', '#F5C26B', '#3FA66B', '#3B82F6', '#A855F7', '#EC4899', '#111827'];
const BRUSH_SIZES = [0.012, 0.024, 0.042]; // fraction of the sticker box

interface Stroke {
  color: string;
  w: number;
  pts: Array<[number, number]>;
}

function paintStroke(ctx: CanvasRenderingContext2D, stroke: Stroke, size: number) {
  // A soft dark edge keeps a stroke visible on a sticker of the same colour (e.g. white on the snowman).
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = Math.max(2, size * 0.008);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineWidth = Math.max(1, stroke.w * size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const pts = stroke.pts;
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0][0] * size, pts[0][1] * size, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    return;
  }
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * size, pts[0][1] * size);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = ((pts[i][0] + pts[i + 1][0]) / 2) * size;
    const my = ((pts[i][1] + pts[i + 1][1]) / 2) * size;
    ctx.quadraticCurveTo(pts[i][0] * size, pts[i][1] * size, mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last[0] * size, last[1] * size);
  ctx.stroke();
  ctx.shadowColor = 'transparent';
}

const SEND_STEPS = ['画像を準備しています', 'サーバーへ送信しています', '送信が完了しました'];
const SEND_TIMEOUT_MS = 45000;

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = window.setTimeout(
      () => reject(new Error('通信に時間がかかっています。送信は完了している可能性があるので、大画面を確認してから、必要ならもう一度お試しください。')),
      SEND_TIMEOUT_MS,
    );
    p.then(
      (v) => {
        window.clearTimeout(t);
        resolve(v);
      },
      (e) => {
        window.clearTimeout(t);
        reject(e);
      },
    );
  });
}

function SendingOverlay({ step, elapsed }: { step: number; elapsed: number }) {
  const { palette } = useStageTheme();
  const percent = step >= 2 ? 100 : step === 1 ? 62 : 22;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-6"
      style={{ background: `rgba(${palette.scrim},0.82)`, backdropFilter: 'blur(3px)' }}
      role="status"
      aria-live="polite"
    >
      <div className="w-full max-w-xs rounded-3xl p-6 text-center" style={{ background: palette.card, color: palette.cardText, border: `3px solid ${palette.cardBorder}` }}>
        <div
          className="mx-auto mb-4 w-12 h-12 rounded-full border-4 border-white/25 border-t-amber-300"
          style={{ animation: step >= 2 ? undefined : 'spin 0.9s linear infinite' }}
        />
        <div className="text-base font-semibold mb-1">{step >= 2 ? '送信完了!' : '送信中…'}</div>
        <div className="h-2.5 rounded-full bg-white/15 overflow-hidden mb-3">
          <div
            className="h-full rounded-full"
            style={{ width: `${percent}%`, background: palette.accent, transition: 'width 600ms ease-out' }}
          />
        </div>
        <ol className="text-left text-sm space-y-1.5 mb-3">
          {SEND_STEPS.map((label, i) => (
            <li key={label} className="flex items-center gap-2" style={{ opacity: i <= step ? 1 : 0.4 }}>
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] shrink-0"
                style={{ background: i < step || step >= 2 ? palette.accent : 'rgba(128,128,128,0.25)', color: palette.accentText }}
              >
                {i < step || step >= 2 ? <Check className="w-3.5 h-3.5" /> : i + 1}
              </span>
              {label}
            </li>
          ))}
        </ol>
        <div className="text-xs text-white/70 tabular-nums">
          経過 {elapsed} 秒{elapsed >= 8 && step < 2 ? ' ・ 通信が混み合っています。このまま閉じずにお待ちください。' : ''}
        </div>
      </div>
    </div>
  );
}

/** Offered right after sending: go and vote for wishes, or stay on the "sent" screen. */
function VotePrompt({ onNo }: { onNo: () => void }) {
  const { palette } = useStageTheme();
  const goVote = () => {
    // Same tab, no reload: App listens to popstate and switches to the vote page.
    window.history.pushState({}, '', '/?mode=vote');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-6"
      style={{ background: `rgba(${palette.scrim},0.7)`, backdropFilter: 'blur(3px)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="vote-prompt-title"
    >
      <div
        className="w-full max-w-sm rounded-3xl p-6 text-center text-white flex flex-col items-center gap-3"
        style={{
          background: palette.card,
          color: palette.cardText,
          border: `2px solid ${palette.highlight}`,
          boxShadow: '0 16px 48px rgba(0,0,0,0.5)',
          animation: 'stage-pop 420ms ease-out both',
        }}
      >
        <div className="text-4xl">🗳️</div>
        <h2 id="vote-prompt-title" className="text-lg font-bold">
          メッセージに投票しますか?
        </h2>
        <p className="text-sm text-white/85 leading-relaxed">
          みんなが送ったメッセージの中から、気に入ったものに ❤ で投票できます。
          <br />
          <span className="font-semibold" style={{ color: palette.highlight }}>
            何件でも投票OK・1メッセージにつき1票(取り消し不可)
          </span>
        </p>
        <div className="w-full flex flex-col gap-2 mt-1">
          <button
            type="button"
            onClick={goVote}
            className="min-h-[48px] rounded-full font-bold cursor-pointer active:scale-[0.98] transition-transform"
            style={{ background: palette.accent, color: palette.accentText }}
          >
            ❤ 投票する
          </button>
          <button
            type="button"
            onClick={onNo}
            className="min-h-[44px] rounded-full text-sm font-semibold cursor-pointer"
            style={{ background: 'rgba(128,128,128,0.22)' }}
          >
            今はしない
          </button>
        </div>
      </div>
    </div>
  );
}

function useViewport() {
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return vp;
}

/** Transparent canvas laid over one sticker. Draws strokes in normalised (0..1) coordinates. */
function StrokeLayer({
  strokes,
  rev,
  size,
  enabled,
  color,
  brushW,
  onChange,
}: {
  strokes: Stroke[];
  rev: number;
  size: number;
  enabled: boolean;
  color: string;
  brushW: number;
  onChange: () => void;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const currentRef = useRef<Stroke | null>(null);
  const dpr = Math.min(2, window.devicePixelRatio || 1);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    for (const s of strokes) paintStroke(ctx, s, size);
  }, [strokes, rev, size, dpr]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    ];
  };

  const redrawLast = () => {
    const ctx = ref.current?.getContext('2d');
    const cur = currentRef.current;
    if (!ctx || !cur) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    for (const s of strokes) paintStroke(ctx, s, size);
  };

  return (
    <canvas
      ref={ref}
      width={Math.round(size * dpr)}
      height={Math.round(size * dpr)}
      className="absolute inset-0 w-full h-full"
      style={{ pointerEvents: enabled ? 'auto' : 'none', touchAction: enabled ? 'none' : 'auto', cursor: enabled ? 'crosshair' : 'default' }}
      onPointerDown={(e) => {
        if (!enabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const stroke: Stroke = { color, w: brushW, pts: [point(e)] };
        strokes.push(stroke);
        currentRef.current = stroke;
        redrawLast();
      }}
      onPointerMove={(e) => {
        const cur = currentRef.current;
        if (!enabled || !cur) return;
        cur.pts.push(point(e));
        redrawLast();
      }}
      onPointerUp={() => {
        if (!currentRef.current) return;
        currentRef.current = null;
        onChange();
      }}
      onPointerCancel={() => {
        if (!currentRef.current) return;
        currentRef.current = null;
        onChange();
      }}
    />
  );
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed'));
    img.src = src;
  });
}

function shapeImageSrc(shape: ShapeOption): string | null {
  if (shape.source === 'builtin') return stickerSrc(shape.id);
  const icon = shape.customIcon;
  if (!icon) return null;
  if (icon.kind === 'image') return icon.imageUrl || null;
  const safe = sanitizeSvgMarkup(icon.svgMarkup);
  if (!safe) return null;
  const withNs = safe.includes('xmlns=') ? safe : safe.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(withNs)}`;
}

/** Sticker + brush strokes flattened into one transparent image (no background). */
async function composeImage(shape: ShapeOption, strokes: Stroke[]): Promise<string | null> {
  const src = shapeImageSrc(shape);
  if (!src) return null;
  const img = await loadImage(src);
  for (const px of [384, 320, 256]) {
    const canvas = document.createElement('canvas');
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const iw = img.naturalWidth || px;
    const ih = img.naturalHeight || px;
    const k = Math.min(px / iw, px / ih);
    ctx.drawImage(img, (px - iw * k) / 2, (px - ih * k) / 2, iw * k, ih * k);
    for (const s of strokes) paintStroke(ctx, s, px);
    let data = canvas.toDataURL('image/webp', 0.9);
    if (!data.startsWith('data:image/webp')) data = canvas.toDataURL('image/png');
    if (data.length <= VALIDATION_LIMITS.WISH_IMAGE_MAX - 2000) return data;
  }
  return null;
}

export function MobileSubmitView({ settings, customIcons }: MobileSubmitViewProps) {
  const { palette } = useStageTheme();
  const shapeOptions = useMemo(
    () => buildAllShapeOptions(customIcons, settings.disabledBuiltInIds, false),
    [customIcons, settings.disabledBuiltInIds],
  );

  const { w: vw, h: vh } = useViewport();
  // phones get a slightly smaller icon; wider screens (PC) keep the original size
  const slideSize = Math.round(Math.max(150, Math.min(vw - 32, 380, vh * 0.4)) * (vw < 640 ? 0.85 : 1));
  const lightsH = Math.round(Math.min(110, Math.max(54, vh * 0.08)));

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  // Guests do not choose their icon: they press ランダム to be given one (keeps duplicates down on the big screen).
  const [picked, setPicked] = useState(false);
  const [brushOn, setBrushOn] = useState(false);
  const [brushColor, setBrushColor] = useState(BRUSH_COLORS[4]);
  const [brushSizeIdx, setBrushSizeIdx] = useState(1);
  const strokesRef = useRef<Record<string, Stroke[]>>({});
  const [rev, setRev] = useState(0);

  const [authorName, setAuthorName] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sendStep, setSendStep] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!submitting) return;
    setElapsed(0);
    const start = Date.now();
    const t = window.setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [submitting]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [entrance, setEntrance] = useState<Entrance>('zoom');
  const [frame, setFrame] = useState<FrameId>('ema');
  const [kind, setKind] = useState<WishKind>('wish');
  const [toName, setToName] = useState('');
  const [kanji, setKanji] = useState('');
  const [fortune, setFortune] = useState<FortuneId | null>(null);
  const [votePrompt, setVotePrompt] = useState(false);
  const [done, setDone] = useState<{
    shape: ShapeOption;
    preview: string | null;
    name: string;
    message: string;
    frame: FrameId;
    kind: WishKind;
    toName: string;
    kanji: string;
    fortune: FortuneId | null;
  } | null>(null);

  const idx = Math.min(activeIdx, Math.max(0, shapeOptions.length - 1));
  const activeShape = shapeOptions[idx];

  const strokesFor = (id: string) => (strokesRef.current[id] ??= []);
  const activeStrokes = activeShape ? strokesFor(activeShape.id) : [];
  const bump = useCallback(() => setRev((r) => r + 1), []);

  const goTo = (i: number) => {
    const el = scrollerRef.current;
    if (!el || shapeOptions.length === 0) return;
    const next = Math.max(0, Math.min(shapeOptions.length - 1, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    setActiveIdx(next);
  };

  /** Jump to a random icon (never the one already shown). */
  const [spinning, setSpinning] = useState(false);
  const [landed, setLanded] = useState(0); // bumps on every landing, to replay the pop
  const spinTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(spinTimer.current), []);

  /** おみくじ: draw a fortune, then spin through the icons fast → slow and stop on one from that fortune's pool. */
  const pickRandom = () => {
    const el = scrollerRef.current;
    const count = shapeOptions.length;
    if (!el || count < 1 || spinning) return;
    const drawn = drawFortune();
    const pool = FORTUNES[drawn].stickers
      .map((id) => shapeOptions.findIndex((o) => o.id === id))
      .filter((i) => i >= 0);
    const fresh = pool.filter((i) => i !== idx || !picked);
    const from = fresh.length > 0 ? fresh : pool;
    const target = from.length > 0 ? from[Math.floor(Math.random() * from.length)] : Math.floor(Math.random() * count);
    setFortune(null);
    setPicked(true);
    const steps = count + ((target - idx + count) % count) || count; // one full lap, then onto the target
    const show = (i: number) => {
      el.scrollTo({ left: i * el.clientWidth, behavior: 'auto' });
      setActiveIdx(i);
    };
    setSpinning(true);
    let k = 0;
    const tick = () => {
      k += 1;
      const cur = (idx + k) % count;
      show(cur);
      if (k >= steps) {
        setSpinning(false);
        setFortune(drawn);
        setEntrance(FORTUNES[drawn].entrance);
        setLanded((n) => n + 1);
        return;
      }
      const p = k / steps; // 0..1: 40ms at first, ~420ms for the last few
      spinTimer.current = window.setTimeout(tick, 40 + 380 * Math.pow(p, 3));
    };
    spinTimer.current = window.setTimeout(tick, 40);
  };

  const onScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    setActiveIdx((prev) => (prev === i ? prev : i));
  };

  // Keep the scroller aligned after a resize / rotation.
  useEffect(() => {
    const el = scrollerRef.current;
    if (el) el.scrollTo({ left: idx * el.clientWidth });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vw]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = authorName.trim();
    const trimmedMsg = normalizeMessage(message);

    if (trimmedName.length < VALIDATION_LIMITS.AUTHOR_MIN) {
      setErrorMsg('お名前またはニックネームを入力してください。');
      return;
    }
    if (trimmedMsg.length < VALIDATION_LIMITS.MESSAGE_MIN) {
      setErrorMsg('メッセージは2文字以上入力してください。');
      return;
    }
    const trimmedTo = toName.trim();
    if (kind !== 'wish' && trimmedTo.length < 1) {
      setErrorMsg('宛先のお名前を入力してください。');
      return;
    }
    if (!activeShape || !picked) {
      setErrorMsg('おみくじを引いてアイコンを受け取ってください。');
      return;
    }

    setSendStep(0);
    setSubmitting(true);
    try {
      const drawn = strokesFor(activeShape.id).filter((s) => s.pts.length > 0);
      let imageData: string | undefined;
      let preview: string | null = null;
      if (drawn.length > 0) {
        try {
          preview = await composeImage(activeShape, drawn);
          if (preview) imageData = preview;
        } catch {
          preview = null; // e.g. a cross-origin custom icon: send the plain sticker instead
        }
      }

      const base = {
        authorName: trimmedName,
        message: trimmedMsg,
        shapeId: activeShape.id,
        shapeLabel: activeShape.label,
        accentColor: activeShape.accentColor,
        entrance,
        frame,
        kind,
        toName: kind === 'wish' ? undefined : trimmedTo,
        kanji: kind === 'wish' ? firstKanji(kanji) || undefined : undefined,
        fortune: fortune ?? undefined,
      };
      setSendStep(1);
      try {
        await withTimeout(submitGuestWish({ ...base, imageData }));
      } catch (err) {
        // Firestore rules that predate the drawing feature reject the extra `imageData` field.
        // Still deliver the wish (with the plain sticker) rather than losing the guest's message.
        if (!imageData) throw err;
        console.warn('Wish with drawing rejected; publish the latest firestore.rules. Sending without the drawing.');
        preview = null;
        await withTimeout(submitGuestWish(base));
      }

      setSendStep(2);
      await new Promise((r) => window.setTimeout(r, 500));
      strokesRef.current[activeShape.id] = [];
      bump();
      setPicked(false); // next wish needs a new おみくじ
      setActiveIdx(0);
      setDone({
        shape: activeShape,
        preview,
        name: trimmedName,
        message: trimmedMsg,
        frame,
        kind,
        toName: kind === 'wish' ? '' : trimmedTo,
        kanji: kind === 'wish' ? firstKanji(kanji) : '',
        fortune,
      });
      setFortune(null);
      setKanji('');
      // Always offer the list of wishes right after sending (the text changes when no votes are left).
      setVotePrompt(true);
      setMessage('');
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      setErrorMsg(
        raw && !raw.includes('Missing or insufficient permissions') && !raw.startsWith('{')
          ? raw
          : '送信できませんでした。しばらくしてからもう一度お試しください。',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const saveKeepsake = async (d: NonNullable<typeof done>) => {
    const blob = await makeKeepsake({
      shapeId: d.shape.id,
      preview: d.preview,
      name: d.name,
      message: d.message,
      frame: d.frame,
      title: settings.eventTitle,
      kind: d.kind,
      toName: d.toName,
      kanji: d.kanji,
      fortune: d.fortune ?? undefined,
    });
    if (!blob) return;
    const file = new File([blob], 'nengajo-2027.png', { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: settings.eventTitle });
        return;
      }
    } catch {
      return; // the guest closed the share sheet
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nengajo-2027.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const cardStyle: React.CSSProperties = {
    border: `3px solid ${palette.cardBorder}`,
    borderRadius: 26,
    background: palette.card,
    color: palette.cardText,
  };
  // Idle chips / round buttons: translucent on dark themes, a soft ink tint on the light theme.
  const chipBg = palette.isLight ? 'rgba(26,38,31,0.08)' : 'rgba(255,255,255,0.14)';
  const chipBorder = palette.isLight ? 'rgba(26,38,31,0.3)' : 'rgba(255,255,255,0.3)';
  const fieldStyle: React.CSSProperties = {
    background: palette.isLight ? 'rgba(26,38,31,0.06)' : 'rgba(0,0,0,0.28)',
    border: `1px solid ${palette.isLight ? 'rgba(26,38,31,0.35)' : 'rgba(255,255,255,0.35)'}`,
    color: palette.cardText,
  };

  return (
    <div
      className="relative min-h-dvh w-full overflow-x-hidden text-white"
      style={{ background: bgGradient(palette, '50% 30%'), color: palette.onBg }}
    >
      {submitting && <SendingOverlay step={sendStep} elapsed={elapsed} />}
      {votePrompt && !submitting && <VotePrompt onNo={() => setVotePrompt(false)} />}
      <WashiBackdrop fixed />
      <div className="fixed inset-x-0 bottom-0 h-[110px] pointer-events-none"><WaveBand height={110} width={vw} /></div>
      <Snowflakes intensity="gentle" width={vw} light={palette.isLight} />
      <LanternRow height={lightsH} width={vw} scale={settings.lanternScale ?? 1} speed={settings.lanternSpeed ?? 1} />

      <main
        className="relative z-10 mx-auto w-full max-w-md px-4 flex flex-col"
        style={{ paddingTop: lightsH * 0.6, paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}
      >
        {done ? (
          <div className="flex flex-col items-center text-center pt-2 gap-4">
            <button
              type="button"
              onClick={() => setDone(null)}
              className="self-start min-h-[44px] px-4 rounded-full text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
              style={{ background: 'rgba(0,0,0,0.3)' }}
            >
              <ArrowLeft className="w-4 h-4" />
              入力画面に戻る
            </button>
            <div className="relative" style={{ width: slideSize, height: slideSize }}>
              {done.preview ? (
                <img src={done.preview} alt="" className="relative w-full h-full object-contain" draggable={false} />
              ) : (
                <ChristmasShapeGraphic shapeId={done.shape.id} customIcons={customIcons} className="relative w-full h-full" />
              )}
            </div>
            <Confetti />
            {(done.kanji || done.fortune) && (
              <div className="flex items-center justify-center gap-4">
                {done.kanji && (
                  <div className="ny-seal" style={{ width: 96, height: 96 }}>
                    <span className="ny-brush" style={{ fontSize: 58, lineHeight: 1 }}>{done.kanji}</span>
                    <span style={{ fontSize: 10, color: '#d7263d', fontWeight: 700 }}>今年の一字</span>
                  </div>
                )}
                {done.fortune && (
                  <div className="ny-stamp ny-brush" style={{ fontSize: 40, padding: '4px 16px' }}>
                    {FORTUNES[done.fortune].label}
                  </div>
                )}
              </div>
            )}
            <div className="inline-flex items-center gap-2 text-lg font-semibold">
              <CheckCircle2 className="w-5 h-5 text-amber-300" />
              <span>送信しました!</span>
            </div>
            <div
              className="px-5 py-2 rounded-full text-base font-bold"
              style={{ background: palette.isLight ? 'rgba(153,27,27,0.1)' : 'rgba(255,210,74,0.18)', color: palette.highlight, animation: 'stage-twinkle 1.4s ease-in-out infinite' }}
            >
              🎉 大画面を見てね! 🎉
            </div>
            <p className="text-sm text-white/85 max-w-xs leading-relaxed">
              あなたのメッセージはイベント会場の大画面に表示されます。画面をご覧ください。
            </p>
            <FramedCard frame={done.frame} radius={26} cornerSize={24} className="w-full px-5 py-4">
              <div className="flex items-center justify-between gap-2 text-xs text-white/85 mb-1.5">
                <span className="font-semibold" style={{ color: palette.highlight }}>
                  {done.toName ? `${WISH_KINDS.find((k) => k.id === done.kind)?.emoji} ${done.toName} さんへ` : ""}
                </span>
                <span className="tracking-[0.1em]">{done.name}</span>
              </div>
              <p className="text-base leading-relaxed break-words" style={MESSAGE_WHITESPACE}>{done.message}</p>
            </FramedCard>
            <button
              type="button"
              onClick={() => void saveKeepsake(done)}
              className="min-h-[48px] w-full rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform"
              style={{ background: 'rgba(255,255,255,0.16)', border: '1px solid rgba(255,255,255,0.45)' }}
            >
              <Download className="w-4 h-4" />
              思い出の画像を保存
            </button>
            <button
              type="button"
              onClick={() => setDone(null)}
              className="min-h-[48px] w-full rounded-full text-sm font-semibold cursor-pointer active:scale-[0.98] transition-transform"
              style={{ background: palette.accent, color: palette.accentText }}
            >
              もう1通送る
            </button>
            <p className="text-[11px] text-white/65">戻ると、前に書いた名前はそのまま残ります。</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <header className="text-center">
              <h1 className="ny-brush text-3xl leading-tight whitespace-nowrap" style={{ color: palette.highlight }}>あけましておめでとう</h1>
              <p className="text-xs text-white/80 mt-0.5">2027 ・ 未年　{settings.eventTitle}</p>
            </header>

            {/* What to send: a wish on an ema, a thank-you, or an otoshidama envelope */}
            <div role="tablist" className="grid grid-cols-3 gap-1 p-1 rounded-full bg-black/25">
              {WISH_KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  role="tab"
                  aria-selected={kind === k.id}
                  onClick={() => setKind(k.id)}
                  className="min-h-[40px] rounded-full text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
                  style={
                    kind === k.id
                      ? { background: palette.accent, color: palette.accentText }
                      : { background: 'transparent', color: palette.onBgSoft }
                  }
                >
                  {k.emoji} {k.label}
                </button>
              ))}
            </div>
            <p className="text-center text-[12px] -mt-1" style={{ color: palette.onBgSoft }}>
              {WISH_KINDS.find((k) => k.id === kind)?.hint}
            </p>

            {(
              <>
            {/* Sticker carousel: swipe to choose, one sticker at a time */}
            <section aria-label="アイコン" className="relative">
              {shapeOptions.length === 0 ? (
                <p className="text-sm py-16 text-center text-white/80">有効なアイコンがありません。</p>
              ) : (
                <>
                  {/* Halo + stars live outside the scroller (it clips), so they fade out softly instead of ending at the icon's box */}
                  {picked && !spinning && (
                    <div
                      key={`glow${landed}`}
                      aria-hidden="true"
                      className="ms-glow absolute pointer-events-none"
                      style={{
                        left: '50%',
                        top: 4 + slideSize / 2,
                        width: slideSize * 1.7,
                        height: slideSize * 1.7,
                        marginLeft: -slideSize * 0.85,
                        marginTop: -slideSize * 0.85,
                        background:
                          'radial-gradient(circle closest-side, rgba(255,236,170,0.65) 0%, rgba(255,236,170,0.3) 38%, rgba(255,236,170,0.1) 65%, rgba(255,236,170,0) 100%)',
                      }}
                    />
                  )}
                  <div
                    ref={scrollerRef}
                    onScroll={onScroll}
                    className="relative flex snap-x snap-mandatory"
                    style={{
                      overflowX: 'hidden', // no swiping: the icon comes from ランダム
                      visibility: picked ? 'visible' : 'hidden',
                      scrollbarWidth: 'none',
                      touchAction: brushOn ? 'none' : 'pan-y',
                    }}
                  >
                    {shapeOptions.map((opt, i) => (
                      <div key={opt.id} className="snap-center shrink-0 w-full flex items-center justify-center py-1">
                        <div className="relative" style={{ width: slideSize, height: slideSize }}>
                          <div
                            key={i === idx ? `a${landed}` : 'i'}
                            className={`absolute inset-0 ${i === idx && !brushOn && !spinning ? 'ms-sway' : ''} ${i === idx && landed > 0 && !spinning ? 'ms-pop' : ''}`}
                          >
                            <ChristmasShapeGraphic
                              shapeId={opt.id}
                              customIcons={customIcons}
                              className="relative w-full h-full pointer-events-none"
                            />
                            <StrokeLayer
                              strokes={strokesFor(opt.id)}
                              rev={rev}
                              size={slideSize}
                              enabled={brushOn && i === idx}
                              color={brushColor}
                              brushW={BRUSH_SIZES[brushSizeIdx]}
                              onChange={bump}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {picked && (
                    <div className="absolute pointer-events-none" style={{ left: '50%', top: 4, width: slideSize, height: slideSize, marginLeft: -slideSize / 2 }}>
                      <div className="absolute" style={{ inset: -slideSize * 0.12 }}>
                        <StarSparkles size={slideSize * 1.24} />
                      </div>
                    </div>
                  )}
                  {!picked && (
                    <div
                      className="absolute inset-x-0 top-0 flex flex-col items-center justify-center text-center"
                      style={{ height: slideSize + 8 }}
                    >
                      <div className="relative" style={{ width: slideSize * 0.6, height: slideSize * 0.6 }}>
                        <div className="ms-sway absolute inset-0 flex items-center justify-center" style={{ fontSize: slideSize * 0.42 }}>⛩️</div>
                        <StarSparkles size={slideSize * 0.6} />
                      </div>
                      <p className="text-sm font-semibold mt-3">おみくじを引いて、アイコンを受け取ろう！</p>
                    </div>
                  )}

                  <div className="mt-1 flex flex-col items-center gap-1" style={{ visibility: picked ? 'visible' : 'hidden' }}>
                    <span className="text-sm font-medium">{activeShape?.label}</span>
                  </div>
                  {picked && fortune && !spinning && (
                    <div key={`f${landed}`} className="mt-2 flex justify-center" style={{ animation: 'ny-draw-pop 650ms ease-out both' }}>
                      <div
                        className="inline-flex items-center gap-3 px-5 py-2 rounded-2xl"
                        style={{ background: '#d7263d', color: '#fff6e0', border: '2px solid #ffe08a', boxShadow: '0 6px 18px rgba(0,0,0,0.3)' }}
                      >
                        <span className="ny-brush text-4xl leading-none">{FORTUNES[fortune].label}</span>
                        <span className="text-xs text-left max-w-[200px] leading-snug">{FORTUNES[fortune].message}</span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* Random pick from every available icon */}
            <button
              type="button"
              onClick={pickRandom}
              disabled={shapeOptions.length < 1 || spinning}
              className="w-full min-h-[44px] rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-40 active:scale-[0.98]"
              style={picked ? { background: chipBg, color: palette.onBg } : { background: palette.accent, color: palette.accentText }}
            >
              <Shuffle className="w-4 h-4" />
              {picked ? 'もう一度おみくじを引く' : 'おみくじを引く'}
            </button>

            {/* Brush */}
            <section className="px-3 py-2.5 rounded-2xl bg-black/25 backdrop-blur-sm flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={!picked}
                  onClick={() => setBrushOn((v) => !v)}
                  aria-pressed={brushOn}
                  className="min-h-[44px] px-4 rounded-full text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-40"
                  style={
                    brushOn
                      ? { background: palette.accent, color: palette.accentText }
                      : { background: chipBg, color: palette.onBg }
                  }
                >
                  <Paintbrush className="w-4 h-4" />
                  {brushOn ? 'ブラシ オン' : 'ブラシ'}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="ひとつ戻す"
                    disabled={activeStrokes.length === 0}
                    onClick={() => {
                      activeStrokes.pop();
                      bump();
                    }}
                    className="w-11 h-11 rounded-full bg-white/14 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                    style={{ background: chipBg }}
                  >
                    <Undo2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="すべて消す"
                    disabled={activeStrokes.length === 0}
                    onClick={() => {
                      if (activeShape) strokesRef.current[activeShape.id] = [];
                      bump();
                    }}
                    className="w-11 h-11 rounded-full flex items-center justify-center disabled:opacity-30 cursor-pointer"
                    style={{ background: chipBg }}
                  >
                    <Eraser className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {brushOn ? (
                <>
                  <div className="flex items-center justify-between gap-1">
                    {BRUSH_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`色 ${c}`}
                        onClick={() => setBrushColor(c)}
                        className="w-8 h-8 rounded-full cursor-pointer shrink-0"
                        style={{
                          background: c,
                          border: brushColor === c ? `3px solid ${palette.accent}` : '2px solid rgba(255,255,255,0.55)',
                        }}
                      />
                    ))}
                    <label
                      className="relative w-8 h-8 rounded-full overflow-hidden cursor-pointer shrink-0 border-2 border-white/55"
                      style={{ background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' }}
                      title="好きな色"
                    >
                      <input
                        type="color"
                        value={brushColor}
                        onChange={(e) => setBrushColor(e.target.value.toUpperCase())}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        aria-label="好きな色"
                      />
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-white/75 shrink-0">太さ</span>
                    {BRUSH_SIZES.map((sz, i) => (
                      <button
                        key={sz}
                        type="button"
                        aria-label={`太さ ${i + 1}`}
                        onClick={() => setBrushSizeIdx(i)}
                        className="w-11 h-9 rounded-full flex items-center justify-center cursor-pointer"
                        style={{
                          background: brushSizeIdx === i ? `color-mix(in srgb, ${palette.accent} 30%, transparent)` : chipBg,
                          border: brushSizeIdx === i ? `1px solid ${palette.accent}` : '1px solid transparent',
                        }}
                      >
                        <span
                          className="rounded-full block"
                          style={{ width: 4 + i * 5, height: 4 + i * 5, background: brushColor }}
                        />
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-white/70 leading-snug">
                    アイコンの上をなぞって描けます。スワイプで選ぶときはブラシをオフにするか、矢印ボタンを使ってください。
                  </p>
                </>
              ) : (
                <p className="text-[11px] text-white/70 leading-snug">
                  おみくじで届いたアイコンに、ブラシをオンにすると絵を描き足せます(描かなくてもOK)。
                </p>
              )}
            </section>

              </>
            )}

            {/* Message */}
            {(
            <section className="px-4 py-4 flex flex-col gap-3" style={cardStyle}>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="wish-author" className="text-xs font-medium text-white/85">
                    {kind === 'wish' ? 'お名前またはニックネーム' : '送り主のお名前'}
                  </label>
                  <span className="text-[11px] tabular-nums text-white/65">
                    {authorName.length}/{VALIDATION_LIMITS.AUTHOR_MAX}
                  </span>
                </div>
                <input
                  id="wish-author"
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.AUTHOR_MAX}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="例: みなみ"
                  className="w-full min-h-[44px] rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-amber-300/70 placeholder:text-white/40"
                  style={fieldStyle}
                />
              </div>

              {kind !== 'wish' && (
                <div>
                  <label htmlFor="wish-to" className="block text-xs font-medium text-white/85 mb-1">
                    {kind === 'otoshidama' ? 'お年玉を贈る相手 (◯◯さんへ)' : 'ありがとうを伝える相手 (◯◯さんへ)'}
                  </label>
                  <input
                    id="wish-to"
                    type="text"
                    maxLength={VALIDATION_LIMITS.AUTHOR_MAX}
                    value={toName}
                    onChange={(e) => setToName(e.target.value)}
                    placeholder="例: 山田さん"
                    className="w-full min-h-[44px] rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-amber-300/70 placeholder:text-white/40"
                    style={fieldStyle}
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="wish-message" className="text-xs font-medium text-white/85">
                    メッセージ
                  </label>
                  <span className="text-[11px] tabular-nums text-white/65">
                    {message.length}/{VALIDATION_LIMITS.MESSAGE_MAX}
                  </span>
                </div>
                <textarea
                  id="wish-message"
                  required
                  rows={4}
                  maxLength={VALIDATION_LIMITS.MESSAGE_MAX}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    kind === 'thanks'
                      ? '今年もたくさん助けてくれてありがとう!来年もよろしくお願いします。'
                      : kind === 'otoshidama'
                        ? '言葉のお年玉です。素敵な一年になりますように!'
                        : '2027年は新しいことに挑戦して、笑顔いっぱいの一年にします!'
                  }
                  className="w-full rounded-xl px-3.5 py-2.5 text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-300/70 resize-none placeholder:text-white/40"
                  style={fieldStyle}
                />
              </div>

              {kind === 'wish' && (
                <div>
                  <div className="text-xs font-medium text-white/85 mb-1.5">今年の一字 (抱負・えらばなくてもOK)</div>
                  <div className="grid grid-cols-8 gap-1.5">
                    {KANJI_CHOICES.map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setKanji(kanji === k ? '' : k)}
                        aria-pressed={kanji === k}
                        className="ny-brush min-h-[40px] rounded-lg text-xl cursor-pointer"
                        style={
                          kanji === k
                            ? { background: palette.accent, color: palette.accentText }
                            : { background: palette.isLight ? 'rgba(26,38,31,0.06)' : 'rgba(0,0,0,0.28)', border: `1px solid ${chipBorder}` }
                        }
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={kanji}
                    onChange={(e) => setKanji(firstKanji(e.target.value))}
                    maxLength={2}
                    placeholder="好きな漢字を1文字"
                    aria-label="今年の一字"
                    className="mt-2 w-full min-h-[40px] rounded-xl px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-amber-300/70 placeholder:text-white/40"
                    style={fieldStyle}
                  />
                </div>
              )}

              <div>
                <div className="text-xs font-medium text-white/85 mb-1.5">登場のしかた (大画面)</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {ENTRANCES.map((en) => (
                    <button
                      key={en.id}
                      type="button"
                      onClick={() => setEntrance(en.id)}
                      aria-pressed={entrance === en.id}
                      className="min-h-[44px] rounded-xl text-sm font-semibold cursor-pointer"
                      style={
                        entrance === en.id
                          ? { background: palette.accent, color: palette.accentText }
                          : { background: palette.isLight ? 'rgba(26,38,31,0.06)' : 'rgba(0,0,0,0.28)', border: `1px solid ${chipBorder}` }
                      }
                    >
                      {en.emoji} {en.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-white/85 mb-1.5">メッセージのフレーム</div>
                <div className="grid grid-cols-4 gap-1.5 mb-3">
                  {FRAMES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFrame(f.id)}
                      aria-pressed={frame === f.id}
                      className="min-h-[44px] rounded-xl text-[11px] whitespace-nowrap font-semibold cursor-pointer"
                      style={
                        frame === f.id
                          ? { background: palette.accent, color: palette.accentText }
                          : { background: palette.isLight ? 'rgba(26,38,31,0.06)' : 'rgba(0,0,0,0.28)', border: `1px solid ${chipBorder}` }
                      }
                    >
                      {f.corner} {f.label}
                    </button>
                  ))}
                </div>
                <FramedCard frame={frame} radius={18} cornerSize={22} className="px-4 py-3 text-center">
                  <p className="ny-brush text-xl leading-snug break-words" style={MESSAGE_WHITESPACE}>
                    {normalizeMessage(message) || 'あけましておめでとう!'}
                  </p>
                </FramedCard>
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-red-300" role="alert">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !activeShape || !picked}
                className="w-full min-h-[50px] rounded-full px-5 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                style={{ background: palette.accent, color: palette.accentText }}
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? '送信中…' : '送信'}</span>
              </button>
            </section>
            )}
          </form>
        )}
      </main>
    </div>
  );
}
