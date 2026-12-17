import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, ImageUp, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react';
import { COSTUMES, composeSelfie, cropFace } from '../lib/costumes';

export interface SelfieResult {
  image: string;
  costumeId: string;
  label: string;
}

interface SelfieStudioProps {
  width: number;
  onChange: (result: SelfieResult | null) => void;
}

// Oval guide inside the preview box (fractions of the box).
const OVAL = { cy: 0.46, rx: 0.34 };

type Stage = 'consent' | 'camera' | 'costume';

export function SelfieStudio({ width, onChange }: SelfieStudioProps) {
  const boxW = Math.round(Math.min(width, 340));
  const boxH = Math.round((boxW * 4) / 3);
  const [stage, setStage] = useState<Stage>('consent');
  const [agreed, setAgreed] = useState(false);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [fileImg, setFileImg] = useState<HTMLImageElement | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const faceRef = useRef<HTMLCanvasElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setReady(false);
  }, []);

  useEffect(() => stopStream, [stopStream]);

  // Camera on while the capture screen is open (unless the guest picked a photo file instead).
  useEffect(() => {
    if (stage !== 'camera' || fileImg) return;
    let cancelled = false;
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('このブラウザではカメラを使えません(HTTPSの安全な接続が必要です)。下の「写真を選ぶ」をお使いください。');
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const v = videoRef.current;
        if (v) {
          v.srcObject = stream;
          void v.play().catch(() => undefined);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('カメラを起動できませんでした。ブラウザのカメラ許可を確認するか、下の「写真を選ぶ」をお使いください。');
        }
      });
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [stage, facing, fileImg, stopStream]);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setFileUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return url;
      });
      setFileImg(img);
      setError(null);
      setStage('camera');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('この画像を読み込めませんでした。');
    };
    img.src = url;
  };

  const capture = async () => {
    const source = fileImg ?? videoRef.current;
    if (!source) return;
    const mirror = !fileImg && facing === 'user';
    const face = cropFace(source, boxW, boxH, OVAL, mirror);
    if (!face) {
      setError('撮影できませんでした。カメラが映ってからもう一度お試しください。');
      return;
    }
    faceRef.current = face;
    stopStream();
    try {
      const list = await Promise.all(COSTUMES.map((c) => composeSelfie(face, c, 384)));
      setPreviews(list);
      setIdx(0);
      setStage('costume');
    } catch {
      setError('衣装の合成に失敗しました。もう一度お試しください。');
    }
  };

  const retake = () => {
    onChange(null);
    setPreviews([]);
    faceRef.current = null;
    setFileImg(null);
    setFileUrl(null);
    setStage('camera');
  };

  // Tell the parent which finished picture is currently selected.
  useEffect(() => {
    if (stage === 'costume' && previews[idx]) {
      onChange({ image: previews[idx], costumeId: COSTUMES[idx].id, label: COSTUMES[idx].label });
    }
  }, [stage, previews, idx, onChange]);

  const goTo = (i: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(COSTUMES.length - 1, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    setIdx(next);
  };
  const onScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    setIdx((p) => (p === i ? p : i));
  };

  const panel = 'rounded-2xl bg-black/25 backdrop-blur-sm';
  const goldBtn = { background: '#F5C26B', color: '#26421f' } as const;

  if (stage === 'consent') {
    return (
      <section className={`${panel} px-4 py-4 flex flex-col gap-3`}>
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck className="w-4 h-4 text-amber-300" />
          自撮りで作るときのご案内
        </div>
        <ul className="text-xs text-white/85 leading-relaxed list-disc pl-4 space-y-1">
          <li>撮影した顔写真(枠の中だけ)に衣装を重ねた画像が、会場の大画面に表示されます。</li>
          <li>画像は送信したメッセージと一緒にシステムへ保存され、主催者が削除すると消えます。</li>
          <li>写真はこの端末のカメラで撮影し、ほかの目的には使いません。</li>
        </ul>
        <label className="flex items-start gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 w-5 h-5 accent-amber-300"
          />
          <span>上記に同意して、顔写真を使います</span>
        </label>
        <button
          type="button"
          disabled={!agreed}
          onClick={() => {
            setFileImg(null);
            setStage('camera');
          }}
          className="min-h-[48px] rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
          style={goldBtn}
        >
          <Camera className="w-4 h-4" />
          カメラを起動する
        </button>
        <button
          type="button"
          disabled={!agreed}
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[44px] rounded-full text-sm font-medium inline-flex items-center justify-center gap-2 bg-white/15 disabled:opacity-40 cursor-pointer"
        >
          <ImageUp className="w-4 h-4" />
          写真を選ぶ
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {error && <p className="text-xs text-red-300">{error}</p>}
      </section>
    );
  }

  if (stage === 'camera') {
    const rx = boxW * OVAL.rx;
    const ry = (rx * 84) / 68;
    const cx = boxW / 2;
    const cy = boxH * OVAL.cy;
    const mirror = !fileImg && facing === 'user';
    return (
      <section className="flex flex-col items-center gap-3">
        <div
          className="relative overflow-hidden rounded-2xl bg-black"
          style={{ width: boxW, height: boxH }}
        >
          {fileUrl && fileImg ? (
            <img src={fileUrl} alt="" className="w-full h-full object-cover" draggable={false} />
          ) : (
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              onLoadedData={() => setReady(true)}
              className="w-full h-full object-cover"
              style={{ transform: mirror ? 'scaleX(-1)' : undefined }}
            />
          )}
          <svg className="absolute inset-0 pointer-events-none" width={boxW} height={boxH} aria-hidden="true">
            <path
              fillRule="evenodd"
              fill="rgba(0,0,0,0.58)"
              d={`M0 0H${boxW}V${boxH}H0Z M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`}
            />
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="10 8" />
          </svg>
          <div className="absolute left-0 right-0 bottom-3 text-center text-xs font-medium drop-shadow">
            枠の中に顔を合わせてください
          </div>
        </div>

        {error && <p className="text-xs text-red-300 text-center max-w-xs">{error}</p>}

        <div className="flex items-center justify-center gap-3 w-full">
          {!fileImg && (
            <button
              type="button"
              aria-label="カメラを切り替え"
              onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}
              className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => void capture()}
            disabled={!fileImg && !ready}
            className="min-h-[56px] px-8 rounded-full text-base font-semibold inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer active:scale-[0.97] transition-transform"
            style={goldBtn}
          >
            <Camera className="w-5 h-5" />
            撮影する
          </button>
          <button
            type="button"
            aria-label="写真を選ぶ"
            onClick={() => fileInputRef.current?.click()}
            className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <ImageUp className="w-5 h-5" />
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => {
            stopStream();
            setFileImg(null);
            setStage('consent');
          }}
          className="text-xs text-white/70 underline underline-offset-4 cursor-pointer"
        >
          やめる
        </button>
      </section>
    );
  }

  // costume
  return (
    <section className="flex flex-col gap-2">
      <div className="relative">
        <div
          ref={scrollerRef}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto"
          style={{ scrollbarWidth: 'none' }}
        >
          {COSTUMES.map((c, i) => (
            <div key={c.id} className="snap-center shrink-0 w-full flex items-center justify-center py-1">
              {previews[i] && (
                <img
                  src={previews[i]}
                  alt={c.label}
                  draggable={false}
                  className="object-contain select-none"
                  style={{ width: boxW, height: boxW }}
                />
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          aria-label="前の衣装"
          onClick={() => goTo(idx - 1)}
          disabled={idx === 0}
          className="absolute left-0 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/30 flex items-center justify-center disabled:opacity-25 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="次の衣装"
          onClick={() => goTo(idx + 1)}
          disabled={idx >= COSTUMES.length - 1}
          className="absolute right-0 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/30 flex items-center justify-center disabled:opacity-25 cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
      <div className="flex flex-col items-center gap-1">
        <span className="text-sm font-medium">{COSTUMES[idx].label}</span>
        <span className="text-[11px] tabular-nums text-white/70">
          {idx + 1} / {COSTUMES.length}
        </span>
      </div>
      <button
        type="button"
        onClick={retake}
        className="self-center min-h-[44px] px-5 rounded-full text-sm font-medium inline-flex items-center gap-2 bg-white/15 cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
        撮り直す
      </button>
    </section>
  );
}
