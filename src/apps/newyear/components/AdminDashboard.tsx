import { bgGradient, THEME_PALETTES, THEME_SCHEDULE } from '../lib/stageTheme';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  LogOut,
  ImagePlus,
  LayoutGrid,
  Monitor,
  Pin,
  Plus,
  Printer,
  QrCode,
  Search,
  ShieldCheck,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { MusicLibraryPanel } from './MusicLibraryPanel';
import {
  createCustomIcon,
  deleteCustomIcon,
  deleteWishById,
  saveStageSettings,
  submitGuestWish,
  toggleCustomIconActive,
  updateWishModeration,
  useWishCounts,
} from '../hooks/useEventData';
import { useWishPages, WISH_PAGE_SIZE } from '../hooks/useWishPages';
import { CHRISTMAS_TRACKS } from '../lib/christmasAudio';
import { getSubmitUrl } from '../lib/submitUrl';
import type { Role } from '../lib/auth';
import {
  BUILT_IN_CHRISTMAS_SHAPES,
  ChristmasShapeGraphic,
  sanitizeSvgMarkup,
} from '../lib/christmasIcons';
import {
  STAGE_THEMES,
  VALIDATION_LIMITS,
  type CardStyle,
  type CustomIcon,
  type MusicTrackId,
  type OrbitSpeed,
  type SnowIntensity,
  type StageSettings,
  type StageThemeId,
  type Wish,
} from '../types/christmas';

interface AdminDashboardProps {
  settings: StageSettings;
  customIcons: CustomIcon[];
  /** admin: everything. manager: messages and the QR code only. */
  role: Role;
  email: string | null;
  onSignOut: () => void | Promise<void>;
  onNavigateMode: (mode: 'display' | 'submit' | 'admin') => void;
}

type AdminTab = 'moderation' | 'icons' | 'customizer' | 'qr-admins';

async function resizeImageFileToDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('画像ファイルを読み込めません。'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('画像ファイルが無効です。'));
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('お使いのブラウザは画像処理に対応していません。'));
          return;
        }
        ctx.clearRect(0, 0, size, size);
        const scale = Math.min(size / img.width, size / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);
        const webp = canvas.toDataURL('image/webp', 0.85);
        if (webp.length <= VALIDATION_LIMITS.IMAGE_URL_MAX) {
          resolve(webp);
          return;
        }
        const png = canvas.toDataURL('image/png');
        if (png.length <= VALIDATION_LIMITS.IMAGE_URL_MAX) {
          resolve(png);
          return;
        }
        reject(new Error('圧縮後も画像が大きすぎます。よりシンプルな画像を選んでください。'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function formatWishTime(wish: Wish): string {
  if (!wish.createdAt) return 'たった今';
  try {
    return wish.createdAt.toDate().toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '--:--';
  }
}

export function AdminDashboard({
  settings,
  customIcons,
  role,
  email,
  onSignOut,
  onNavigateMode,
}: AdminDashboardProps) {
  const isAdmin = role === 'admin';
  const [activeTab, setActiveTabRaw] = useState<AdminTab>('moderation');
  // managers cannot open the admin-only tabs (icons, screen customiser / settings)
  const setActiveTab = (t: AdminTab) => setActiveTabRaw(!isAdmin && (t === 'icons' || t === 'customizer') ? 'moderation' : t);
  const [searchQuery, setSearchQuery] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // The message list is paged on the server (20 per page, name prefix search) and the totals are server-side
  // counts, so the admin never downloads the whole list.
  const {
    wishes,
    loading: wishesLoading,
    error: wishesError,
    page: wishPage,
    term: wishTerm,
    hasPrev,
    hasNext,
    next: nextPage,
    prev: prevPage,
    search: searchWishes,
    refresh: refreshWishes,
    patchWish,
    removeWish,
  } = useWishPages();
  const { counts, reload: reloadCounts } = useWishCounts();

  // Search only after typing stops, and never for an unchanged term (no needless requests).
  useEffect(() => {
    const t = window.setTimeout(() => searchWishes(searchQuery.trim()), 600);
    return () => window.clearTimeout(t);
  }, [searchQuery, searchWishes]);

  // Local draft for Stage Customizer
  const [draftSettings, setDraftSettings] = useState<Omit<StageSettings, 'updatedAt'>>({
    eventTitle: settings.eventTitle,
    eventSubtitle: settings.eventSubtitle,
    theme: settings.theme,
    orbitSpeed: settings.orbitSpeed,
    snowIntensity: settings.snowIntensity,
    cardStyle: settings.cardStyle,
    musicEnabled: settings.musicEnabled,
    musicTrack: settings.musicTrack,
    autoApprove: settings.autoApprove,
    showQrCode: settings.showQrCode,
    allowPhotoUpload: settings.allowPhotoUpload,
    qrScale: settings.qrScale,
    stickerBounce: settings.stickerBounce,
    themeAuto: settings.themeAuto,
    lanternScale: settings.lanternScale,
    lanternSpeed: settings.lanternSpeed,
    newYearAt: settings.newYearAt,
    messageFontScale: settings.messageFontScale,
    messageLines: settings.messageLines,
    messageBoxScale: settings.messageBoxScale,
    iconScale: settings.iconScale,
    iconSpeed: settings.iconSpeed,
    countdownSize: settings.countdownSize,
    musicOff: settings.musicOff,
    disabledBuiltInIds: settings.disabledBuiltInIds,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setDraftSettings({
      eventTitle: settings.eventTitle,
      eventSubtitle: settings.eventSubtitle,
      theme: settings.theme,
      orbitSpeed: settings.orbitSpeed,
      snowIntensity: settings.snowIntensity,
      cardStyle: settings.cardStyle,
      musicEnabled: settings.musicEnabled,
      musicTrack: settings.musicTrack,
      autoApprove: settings.autoApprove,
      showQrCode: settings.showQrCode,
    allowPhotoUpload: settings.allowPhotoUpload,
    qrScale: settings.qrScale,
    stickerBounce: settings.stickerBounce,
    themeAuto: settings.themeAuto,
    lanternScale: settings.lanternScale,
    lanternSpeed: settings.lanternSpeed,
    newYearAt: settings.newYearAt,
    messageFontScale: settings.messageFontScale,
    messageLines: settings.messageLines,
    messageBoxScale: settings.messageBoxScale,
    iconScale: settings.iconScale,
    iconSpeed: settings.iconSpeed,
    countdownSize: settings.countdownSize,
    musicOff: settings.musicOff,
      disabledBuiltInIds: settings.disabledBuiltInIds,
    });
  }, [settings]);

  // Quick Post Wish by Admin
  const [quickAuthor, setQuickAuthor] = useState('主催者');
  const [quickMessage, setQuickMessage] = useState('');
  const [quickPosting, setQuickPosting] = useState(false);

  // Custom Icon Creator State
  const [iconLabel, setIconLabel] = useState('');
  const [iconKind, setIconKind] = useState<'image' | 'svg'>('image');
  const [iconImageUrl, setIconImageUrl] = useState('');
  const [iconSvgMarkup, setIconSvgMarkup] = useState('');
  const [iconColor, setIconColor] = useState('#E8C57B');
  const [creatingIcon, setCreatingIcon] = useState(false);


  const [copiedLink, setCopiedLink] = useState(false);
  const submitUrl = useMemo(() => getSubmitUrl(), []);

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const filteredWishes = wishes;

  // --- Handlers ---
  const handleTogglePin = async (wish: Wish) => {
    try {
      await updateWishModeration(wish, { pinned: !wish.pinned });
      patchWish(wish.id, { pinned: !wish.pinned });
      reloadCounts();
      showToast(!wish.pinned ? 'メッセージを画面にピン留めしました。' : 'ピン留めを解除しました。');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ピン留めできません。');
    }
  };

  const handleDeleteWish = async (wishId: string) => {
    try {
      await deleteWishById(wishId);
      removeWish(wishId);
      reloadCounts();
      showToast('メッセージを削除しました。');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'メッセージを削除できません。');
    }
  };

  const handleQuickPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickMessage.trim()) return;
    setQuickPosting(true);
    try {
      await submitGuestWish({
        authorName: quickAuthor.trim() || '主催者',
        message: quickMessage.trim(),
        shapeId: 'hitsuji',
        shapeLabel: 'ひつじ',
        accentColor: '#E8C57B',
      });
      setQuickMessage('');
      refreshWishes(); // the new wish is on page 1
      reloadCounts();
      showToast('管理者のメッセージをメイン画面に表示しました。');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'メッセージを投稿できません。');
    } finally {
      setQuickPosting(false);
    }
  };

  const handleSaveSettings = async (nextOverride?: Omit<StageSettings, 'updatedAt'>) => {
    const payload = nextOverride ?? draftSettings;
    setSavingSettings(true);
    try {
      await saveStageSettings(payload);
      showToast('メイン画面の設定をリアルタイムで更新しました。');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '設定を保存できません。');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleBuiltInIcon = async (shapeId: string) => {
    const exists = settings.disabledBuiltInIds.includes(shapeId);
    const nextDisabled = exists
      ? settings.disabledBuiltInIds.filter((id) => id !== shapeId)
      : [...settings.disabledBuiltInIds, shapeId];

    const nextSettings: Omit<StageSettings, 'updatedAt'> = {
      ...draftSettings,
      disabledBuiltInIds: nextDisabled,
    };
    setDraftSettings(nextSettings);
    await handleSaveSettings(nextSettings);
  };

  const handleUploadIconFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.type === 'image/svg+xml') {
        const text = await file.text();
        const cleaned = sanitizeSvgMarkup(text);
        if (!cleaned) {
          showToast('SVGファイルが無効です。');
          return;
        }
        setIconKind('svg');
        setIconSvgMarkup(cleaned);
        showToast('SVGを読み込みました。');
      } else {
        const dataUri = await resizeImageFileToDataUri(file);
        setIconKind('image');
        setIconImageUrl(dataUri);
        showToast('画像を圧縮して読み込みました。');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : '画像ファイルを処理できません。');
    }
  };

  const handleCreateCustomIcon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingIcon(true);
    try {
      if (iconKind === 'svg') {
        const cleaned = sanitizeSvgMarkup(iconSvgMarkup);
        if (!cleaned) {
          showToast('有効な<svg>コードを入力してください。');
          setCreatingIcon(false);
          return;
        }
        await createCustomIcon({
          label: iconLabel,
          kind: 'svg',
          svgMarkup: cleaned,
          imageUrl: '',
          accentColor: iconColor,
          uid: 'admin',
        });
      } else {
        if (!iconImageUrl.trim()) {
          showToast('画像をアップロードするか、HTTPSのURLを貼り付けてください。');
          setCreatingIcon(false);
          return;
        }
        await createCustomIcon({
          label: iconLabel,
          kind: 'image',
          svgMarkup: '',
          imageUrl: iconImageUrl.trim(),
          accentColor: iconColor,
          uid: 'admin',
        });
      }
      setIconLabel('');
      setIconImageUrl('');
      setIconSvgMarkup('');
      showToast('カスタムアイコンを追加しました。');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'アイコンを作成できません。');
    } finally {
      setCreatingIcon(false);
    }
  };

  const handleCopySubmitLink = async () => {
    try {
      await navigator.clipboard.writeText(submitUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('リンクをコピーできません。');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar Navigation (240px) */}
      <aside className="w-full lg:w-[252px] border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/60 flex flex-col shrink-0 print:hidden">
        <div className="px-5 py-5 border-b border-slate-800 flex items-center justify-between lg:block">
          <div>
            <span className="font-display text-2xl font-semibold text-amber-200 block">
              Happy New Year Wall
            </span>
            <span className="text-xs text-slate-400">ライブイベント管理</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateMode('display')}
            className="lg:hidden px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
          >
            メイン画面
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="lg:hidden px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
          >
            ログアウト
          </button>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('moderation')}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'moderation'
                ? 'bg-slate-800 text-amber-200'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>メッセージ管理</span>
          </button>

          {isAdmin && (
            <>
          <button
            type="button"
            onClick={() => setActiveTab('icons')}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'icons'
                ? 'bg-slate-800 text-amber-200'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
            }`}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span>アイコン管理</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('customizer')}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'customizer'
                ? 'bg-slate-800 text-amber-200'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
            }`}
          >
            <Sliders className="w-4 h-4 shrink-0" />
            <span>画面のカスタマイズ</span>
          </button>

            </>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('qr-admins')}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'qr-admins'
                ? 'bg-slate-800 text-amber-200'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
            }`}
          >
            <QrCode className="w-4 h-4 shrink-0" />
            <span>イベントQRコード</span>
          </button>
        </nav>

        <div className="mt-auto hidden lg:block p-4 border-t border-slate-800 space-y-3">
          <div className="text-xs text-slate-400 break-all">
            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mr-1.5 ${isAdmin ? 'bg-amber-200 text-slate-950' : 'bg-sky-300 text-slate-950'}`}>
              {isAdmin ? 'ADMIN' : 'MANAGER'}
            </span>
            {email}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateMode('display')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>画面</span>
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>ログアウト</span>
            </button>
          </div>
          <a
            href="/?mode=event"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-amber-200/40 text-xs font-semibold text-amber-100 hover:bg-slate-800 cursor-pointer"
          >
            🎄🎍 イベント切替 (Christmas / New Year)
          </a>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Context Bar */}
        <header className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="text-sm text-slate-400">
            <span>管理</span>
            <span className="mx-2">/</span>
            <span className="text-slate-100 font-medium">
              {activeTab === 'moderation' && 'メッセージ管理'}
              {activeTab === 'icons' && '新年アイコン管理'}
              {activeTab === 'customizer' && 'ライブ画面のカスタマイズ'}
              {activeTab === 'qr-admins' && 'イベントQRコード'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {feedbackMsg && (
              <span className="text-xs font-medium text-emerald-400">{feedbackMsg}</span>
            )}
            <button
              type="button"
              onClick={() => onNavigateMode('submit')}
              className="px-3.5 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              送信ページを開く
            </button>
            <button
              type="button"
              onClick={() => onNavigateMode('display')}
              className="px-3.5 py-2 rounded-lg bg-amber-200 text-slate-950 text-xs font-semibold hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              メイン画面を見る
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {/* TAB 1: MODERATION */}
          {activeTab === 'moderation' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 border border-slate-800 bg-slate-900/50 rounded-xl p-4">
                <div>
                  <div className="text-xs text-slate-400">メッセージ総数</div>
                  <div className="text-2xl font-semibold text-amber-300 tabular-nums mt-0.5">
                    {counts ? counts.total : '…'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">ピン留め中</div>
                  <div className="text-2xl font-semibold text-emerald-400 tabular-nums mt-0.5">
                    {counts ? counts.pinned : '…'}
                  </div>
                </div>
              </div>

              {/* Filter & Search Bar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div />
                <div className="flex items-center gap-3">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="名前で検索 (先頭一致)…"
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-800 bg-slate-900 text-xs text-slate-100 focus:outline-none focus:border-amber-200"
                    />
                  </div>
                </div>
              </div>

              {/* Moderation Queue List */}
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/40">
                {wishesLoading ? (
                  <div className="p-8 text-center text-sm text-slate-400">
                    メッセージを読み込み中…
                  </div>
                ) : wishesError ? (
                  <div className="p-8 text-center text-sm text-red-300">{wishesError}</div>
                ) : filteredWishes.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-400">
                    メッセージがありません。
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800">
                    {filteredWishes.map((wish) => (
                      <div
                        key={wish.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-slate-900/70 transition-colors"
                      >
                        <div className="flex items-start gap-3.5 flex-1 min-w-0">
                          <div
                            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${wish.accentColor}20` }}
                          >
                            {wish.imageData ? (
                              <img src={wish.imageData} alt="" className="w-9 h-9 object-contain" draggable={false} />
                            ) : (
                              <ChristmasShapeGraphic
                                shapeId={wish.shapeId}
                                customIcons={customIcons}
                                className="w-8 h-8"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                              <span className="font-semibold text-slate-100">{wish.authorName}</span>
                              <span aria-hidden="true">·</span>
                              <span>{wish.shapeLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{formatWishTime(wish)}</span>
                              {wish.pinned && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-amber-200 font-medium">ピン留め中</span>
                                </>
                              )}
                            </div>
                            <p className="mt-1 text-sm text-slate-200 break-words" style={{ whiteSpace: 'pre-wrap' }}>
                              “{wish.message}”
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {(
                            <button
                              type="button"
                              onClick={() => handleTogglePin(wish)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                                wish.pinned
                                  ? 'bg-amber-200 text-slate-950 border-amber-200'
                                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                              }`}
                            >
                              <Pin className="w-3.5 h-3.5" />
                              {wish.pinned ? 'ピン解除' : 'ピン留め'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteWish(wish.id)}
                            aria-label="メッセージを削除"
                            className="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pagination: 20 per page, one request per page */}
              {(hasPrev || hasNext) && (
                <nav className="flex items-center justify-between gap-3" aria-label="ページ送り">
                  <button
                    type="button"
                    onClick={prevPage}
                    disabled={!hasPrev || wishesLoading}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-35 cursor-pointer disabled:cursor-default"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    前へ
                  </button>
                  <span className="text-xs text-slate-300 tabular-nums">
                    {wishPage + 1} ページ
                    <span className="text-slate-500"> ({WISH_PAGE_SIZE}件ずつ{wishTerm ? `・「${wishTerm}」で検索中` : ''})</span>
                  </span>
                  <button
                    type="button"
                    onClick={nextPage}
                    disabled={!hasNext || wishesLoading}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-35 cursor-pointer disabled:cursor-default"
                  >
                    次へ
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </nav>
              )}

              {/* Quick Admin Broadcast Form */}
              <form
                onSubmit={handleQuickPost}
                className="border border-slate-800 rounded-xl p-5 bg-slate-900/40 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
              >
                <div className="sm:w-48">
                  <label className="block text-xs text-slate-400 mb-1">表示名(管理者)</label>
                  <input
                    type="text"
                    maxLength={VALIDATION_LIMITS.AUTHOR_MAX}
                    value={quickAuthor}
                    onChange={(e) => setQuickAuthor(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-100"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs text-slate-400 mb-1">
                    メッセージ・お知らせをメイン画面にすぐ投稿
                  </label>
                  <input
                    type="text"
                    maxLength={VALIDATION_LIMITS.MESSAGE_MAX}
                    value={quickMessage}
                    onChange={(e) => setQuickMessage(e.target.value)}
                    placeholder="皆さま、あけましておめでとうございます!"
                    className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={quickPosting || !quickMessage.trim()}
                  className="px-4 py-2 rounded-lg bg-amber-200 text-slate-950 text-xs font-semibold hover:bg-amber-100 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  画面に表示
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: ICON MANAGER */}
          {isAdmin && activeTab === 'icons' && (
            <div className="space-y-8">
              {/* Create Custom Icon Form */}
              <form
                onSubmit={handleCreateCustomIcon}
                className="border border-slate-800 rounded-xl p-6 bg-slate-900/40 space-y-5"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      カスタムアイコンを追加
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      PNG/JPG/WebP/SVG画像(イベントロゴ、マスコットなど)をアップロード、またはSVGコードを貼り付けると、QRから来た参加者が選べます。
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">アイコン名</label>
                    <input
                      type="text"
                      required
                      maxLength={VALIDATION_LIMITS.ICON_LABEL_MAX}
                      value={iconLabel}
                      onChange={(e) => setIconLabel(e.target.value)}
                      placeholder="例: 会社ロゴ、ジンジャーマン"
                      className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-sm text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">アクセントカラー</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={iconColor}
                        onChange={(e) => setIconColor(e.target.value)}
                        className="w-10 h-9 rounded border border-slate-700 bg-transparent cursor-pointer"
                      />
                      <input
                        type="text"
                        value={iconColor}
                        onChange={(e) => setIconColor(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 text-xs font-mono text-slate-200"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">形式</label>
                    <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setIconKind('image')}
                        className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                          iconKind === 'image' ? 'bg-slate-800 text-amber-200' : 'text-slate-400'
                        }`}
                      >
                        画像 / アップロード
                      </button>
                      <button
                        type="button"
                        onClick={() => setIconKind('svg')}
                        className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                          iconKind === 'svg' ? 'bg-slate-800 text-amber-200' : 'text-slate-400'
                        }`}
                      >
                        SVGコード
                      </button>
                    </div>
                  </div>
                </div>

                {iconKind === 'image' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">
                        端末から画像を選択(128×128に自動最適化)
                      </label>
                      <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-slate-700 bg-slate-950/60 hover:border-amber-200/60 text-xs text-slate-300 cursor-pointer">
                        <ImagePlus className="w-4 h-4 text-amber-200" />
                        <span>PNG、JPG、WebP、SVG画像を選択</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          onChange={handleUploadIconFile}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">
                        またはHTTPSの画像URLを貼り付け
                      </label>
                      <input
                        type="url"
                        value={iconImageUrl.startsWith('data:') ? '' : iconImageUrl}
                        onChange={(e) => setIconImageUrl(e.target.value)}
                        placeholder="https://example.com/holiday-icon.png"
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-100"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      SVGベクターコード(安全、viewBox 0 0 64 64)
                    </label>
                    <textarea
                      rows={3}
                      value={iconSvgMarkup}
                      onChange={(e) => setIconSvgMarkup(e.target.value)}
                      placeholder='<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="22" fill="#E8C57B"/></svg>'
                      className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-950 font-mono text-xs text-slate-200"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl border border-slate-700 flex items-center justify-center"
                      style={{ backgroundColor: `${iconColor}20` }}
                    >
                      {iconKind === 'image' && iconImageUrl ? (
                        <img
                          src={iconImageUrl}
                          alt="プレビュー"
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 object-contain"
                        />
                      ) : iconKind === 'svg' && sanitizeSvgMarkup(iconSvgMarkup) ? (
                        <span
                          className="w-8 h-8 inline-flex"
                          dangerouslySetInnerHTML={{
                            __html: sanitizeSvgMarkup(iconSvgMarkup) || '',
                          }}
                        />
                      ) : (
                        <span className="text-[10px] text-slate-500">Preview</span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">表示サイズのプレビュー</span>
                  </div>

                  <button
                    type="submit"
                    disabled={creatingIcon || !iconLabel.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-200 text-slate-950 text-xs font-semibold hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{creatingIcon ? '保存中…' : 'アイコンを追加'}</span>
                  </button>
                </div>
              </form>

              {/* Custom Icons Grid */}
              <div>
                <h3 className="text-sm font-semibold text-white mb-3">
                  カスタムアイコン ({customIcons.length})
                </h3>
                {customIcons.length === 0 ? (
                  <p className="text-xs text-slate-400 border border-slate-800 rounded-xl p-6 text-center">
                    カスタムアイコンはまだありません。上のフォームから追加してください。
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {customIcons.map((icon) => (
                      <div
                        key={icon.id}
                        className="border border-slate-800 bg-slate-900/50 rounded-xl p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${icon.accentColor}22` }}
                          >
                            <ChristmasShapeGraphic
                              shapeId={icon.id}
                              customIcons={customIcons}
                              className="w-7 h-7"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-100 truncate">
                              {icon.label}
                            </div>
                            <div className="text-xs text-slate-400">
                              {icon.active ? '有効' : '非表示'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleCustomIconActive(icon)}
                            title={icon.active ? '送信ページから隠す' : '送信ページに表示'}
                            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
                          >
                            {icon.active ? (
                              <Eye className="w-4 h-4" />
                            ) : (
                              <EyeOff className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCustomIcon(icon.id)}
                            title="アイコンを削除"
                            className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Built-in Icons Toggle Grid */}
              <div>
                <h3 className="text-sm font-semibold text-white mb-3">
                  標準の新年アイコン ({BUILT_IN_CHRISTMAS_SHAPES.length})
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {BUILT_IN_CHRISTMAS_SHAPES.map((shape) => {
                    const isDisabled = settings.disabledBuiltInIds.includes(shape.id);
                    return (
                      <div
                        key={shape.id}
                        className={`border rounded-xl p-3 flex items-center justify-between gap-2 ${
                          isDisabled
                            ? 'border-slate-800/60 bg-slate-900/20 opacity-55'
                            : 'border-slate-800 bg-slate-900/50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {shape.renderSvg('w-7 h-7 shrink-0')}
                          <span className="text-xs font-medium text-slate-200 truncate">
                            {shape.label}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleBuiltInIcon(shape.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 shrink-0 cursor-pointer"
                          title={isDisabled ? 'アイコンを再表示' : 'アイコンを隠す'}
                        >
                          {isDisabled ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LIVE STAGE CUSTOMIZER */}
          {isAdmin && activeTab === 'customizer' && (
            <div className="space-y-6 max-w-4xl">
              <div className="border border-slate-800 rounded-xl p-6 bg-slate-900/40 space-y-5">
                <h2 className="text-base font-semibold text-white">
                  メイン画面の内容とデザイン(リアルタイム更新)
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">イベントタイトル</label>
                    <input
                      type="text"
                      maxLength={VALIDATION_LIMITS.EVENT_TITLE_MAX}
                      value={draftSettings.eventTitle}
                      onChange={(e) =>
                        setDraftSettings((s) => ({ ...s, eventTitle: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-800 bg-slate-950 text-sm text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">サブタイトル</label>
                    <input
                      type="text"
                      maxLength={VALIDATION_LIMITS.EVENT_SUBTITLE_MAX}
                      value={draftSettings.eventSubtitle}
                      onChange={(e) =>
                        setDraftSettings((s) => ({ ...s, eventSubtitle: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-800 bg-slate-950 text-sm text-slate-100"
                    />
                  </div>
                </div>

                {/* Theme Presets */}
                <div>
                  <label className="block text-xs text-slate-400 mb-2">カラーテーマ</label>
                  <label className="flex items-start gap-2.5 mb-3 p-3 rounded-xl border border-slate-800 bg-slate-950/50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftSettings.themeAuto}
                      onChange={(e) => setDraftSettings((s) => ({ ...s, themeAuto: e.target.checked }))}
                      className="mt-0.5 accent-amber-300"
                    />
                    <span>
                      <span className="block text-sm font-medium text-slate-100">時間帯で自動的に切り替える</span>
                      <span className="block text-xs text-slate-400 mt-0.5">
                        {THEME_SCHEDULE.map((s) => `${STAGE_THEMES[s.id].name} ${s.label}`).join(' / ')}
                        。切り替わるときは光が広がるように滑らかに変わります。オフにすると下で選んだテーマに固定されます。
                      </span>
                    </span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {Object.values(STAGE_THEMES).map((t) => {
                      const active = draftSettings.theme === t.id && !draftSettings.themeAuto;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            setDraftSettings((s) => ({ ...s, theme: t.id as StageThemeId }))
                          }
                          className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                            active
                              ? 'border-amber-200 bg-slate-800/80'
                              : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <span
                              className="w-5 h-5 rounded-md border border-white/20 shrink-0"
                              style={{ background: bgGradient(THEME_PALETTES[t.id]) }}
                            />
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: THEME_PALETTES[t.id].accent }}
                            />
                            <span className="text-xs font-semibold text-slate-100 truncate">
                              {t.name}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-snug">{t.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Motion, Snow, Card Style & Music */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      動きの速さ
                    </label>
                    <select
                      value={draftSettings.orbitSpeed}
                      onChange={(e) =>
                        setDraftSettings((s) => ({
                          ...s,
                          orbitSpeed: e.target.value as OrbitSpeed,
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-100"
                    >
                      <option value="slow">ゆっくり、読みやすく</option>
                      <option value="gentle">ほどよいペース</option>
                      <option value="paused">一時停止</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">花びらのエフェクト</label>
                    <select
                      value={draftSettings.snowIntensity}
                      onChange={(e) =>
                        setDraftSettings((s) => ({
                          ...s,
                          snowIntensity: e.target.value as SnowIntensity,
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-100"
                    >
                      <option value="off">なし</option>
                      <option value="gentle">そよ風の花びら</option>
                      <option value="festive">花吹雪</option>
                      <option value="blizzard">桜吹雪</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">メッセージカードのスタイル</label>
                    <select
                      value={draftSettings.cardStyle}
                      onChange={(e) =>
                        setDraftSettings((s) => ({
                          ...s,
                          cardStyle: e.target.value as CardStyle,
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-100"
                    >
                      <option value="editorial">洗練されたミニマル</option>
                      <option value="glass">モダンなすりガラス</option>
                      <option value="ornament">お祭り風の丸み</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">BGM</label>
                    <select
                      value={draftSettings.musicTrack}
                      onChange={(e) =>
                        setDraftSettings((s) => ({
                          ...s,
                          musicTrack: e.target.value as MusicTrackId,
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-100"
                    >
                      {Object.values(CHRISTMAS_TRACKS).map((track) => (
                        <option key={track.id} value={track.id}>
                          {track.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <MusicLibraryPanel />

                {/* Operational Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-800 bg-slate-950/50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftSettings.showQrCode}
                      onChange={(e) =>
                        setDraftSettings((s) => ({ ...s, showQrCode: e.target.checked }))
                      }
                      className="mt-0.5 w-4 h-4 accent-amber-300"
                    />
                    <div>
                      <div className="text-sm font-medium text-slate-100">
                        画面にQRコードを表示
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        参加者はイベントの大型スクリーンのQRコードを直接読み取れます。
                      </div>
                    </div>
                  </label>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/50">
                  <div className="text-sm font-medium text-slate-100">新年のカウントダウン (日本時間)</div>
                  <input
                    type="datetime-local"
                    value={draftSettings.newYearAt.slice(0, 16)}
                    onChange={(e) =>
                      setDraftSettings((s) => ({ ...s, newYearAt: e.target.value ? `${e.target.value}:00+09:00` : '' }))
                    }
                    className="mt-2 w-full px-3 py-2.5 rounded-lg border border-slate-800 bg-slate-950 text-xs text-slate-100"
                    aria-label="新年の開始時刻"
                  />
                  <div className="text-xs text-slate-400 mt-1">
                    メイン画面に、この時刻までのカウントダウンを表示します。時刻になると全ての絵馬が輝き、金色の花火が上がります。空にするとカウントダウンは表示されません。「保存」で反映されます。
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/50">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-slate-100">QRコードの大きさ</div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-amber-200 tabular-nums w-14 text-right">
                        {Math.round(draftSettings.qrScale * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setDraftSettings((s) => ({ ...s, qrScale: 1 }))}
                        className="px-2.5 py-1 rounded-lg border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        標準
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={250}
                    step={5}
                    value={Math.round(draftSettings.qrScale * 100)}
                    onChange={(e) => setDraftSettings((s) => ({ ...s, qrScale: Number(e.target.value) / 100 }))}
                    className="mt-3 w-full accent-amber-300"
                    aria-label="QRコードの大きさ"
                  />
                  <div className="text-xs text-slate-400 mt-1">
                    メイン画面下部のQRコード全体（枠・ロゴ・帯）を拡大・縮小します。画面に収まる大きさまでに自動で制限されます。「保存」で反映されます。
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/50">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-slate-100">ステッカーの弾み</div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-amber-200 tabular-nums w-14 text-right">
                        {Math.round(draftSettings.stickerBounce * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setDraftSettings((s) => ({ ...s, stickerBounce: 1 }))}
                        className="px-2.5 py-1 rounded-lg border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        標準
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={150}
                    step={5}
                    value={Math.round(draftSettings.stickerBounce * 100)}
                    onChange={(e) => setDraftSettings((s) => ({ ...s, stickerBounce: Number(e.target.value) / 100 }))}
                    className="mt-3 w-full accent-amber-300"
                    aria-label="ステッカーの弾み"
                  />
                  <div className="text-xs text-slate-400 mt-1">
                    ステッカー同士がぶつかったときの弾み方です。ぶつかると少し潰れて元に戻り、強い衝突では金色の波紋が広がります。値が大きいほどよく弾み、よく潰れます。「保存」で反映されます。
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/50">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-slate-100">提灯の大きさ</div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-amber-200 tabular-nums w-14 text-right">
                        {Math.round(draftSettings.lanternScale * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setDraftSettings((s) => ({ ...s, lanternScale: 1, lanternSpeed: 1 }))}
                        className="px-2.5 py-1 rounded-lg border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        標準
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={200}
                    step={5}
                    value={Math.round(draftSettings.lanternScale * 100)}
                    onChange={(e) => setDraftSettings((s) => ({ ...s, lanternScale: Number(e.target.value) / 100 }))}
                    className="mt-3 w-full accent-amber-300"
                    aria-label="提灯の大きさ"
                  />
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-slate-100">提灯の揺れる速さ</div>
                    <span className="text-sm font-semibold text-amber-200 tabular-nums w-14 text-right">
                      {draftSettings.lanternSpeed === 0 ? '停止' : `${Math.round(draftSettings.lanternSpeed * 100)}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={300}
                    step={10}
                    value={Math.round(draftSettings.lanternSpeed * 100)}
                    onChange={(e) => setDraftSettings((s) => ({ ...s, lanternSpeed: Number(e.target.value) / 100 }))}
                    className="mt-2 w-full accent-amber-300"
                    aria-label="提灯の揺れる速さ"
                  />
                  <div className="text-xs text-slate-400 mt-1">
                    画面上部の提灯とその房が風に揺れます。0%で停止します。「保存」で反映されます。
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/50">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-slate-100">メッセージの文字サイズ</div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-amber-200 tabular-nums w-14 text-right">
                        {Math.round(draftSettings.messageFontScale * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setDraftSettings((s) => ({ ...s, messageFontScale: 1, messageLines: 2, messageBoxScale: 1 }))}
                        className="px-2.5 py-1 rounded-lg border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        標準
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={200}
                    step={5}
                    value={Math.round(draftSettings.messageFontScale * 100)}
                    onChange={(e) => setDraftSettings((s) => ({ ...s, messageFontScale: Number(e.target.value) / 100 }))}
                    className="mt-3 w-full accent-amber-300"
                    aria-label="メッセージの文字サイズ"
                  />
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-slate-100">メッセージ枠の横幅</div>
                    <span className="text-sm font-semibold text-amber-200 tabular-nums w-14 text-right">
                      {Math.round(draftSettings.messageBoxScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={200}
                    step={5}
                    value={Math.round(draftSettings.messageBoxScale * 100)}
                    onChange={(e) => setDraftSettings((s) => ({ ...s, messageBoxScale: Number(e.target.value) / 100 }))}
                    className="mt-2 w-full accent-amber-300"
                    aria-label="メッセージ枠の横幅"
                  />
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-slate-100">表示する最大行数</div>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setDraftSettings((s) => ({ ...s, messageLines: n }))}
                          className={`w-8 h-8 rounded-lg border text-sm cursor-pointer ${
                            draftSettings.messageLines === n
                              ? 'border-amber-300 bg-amber-300/20 text-amber-100'
                              : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    メイン画面に表示されるメッセージの文字の大きさ・枠の横幅・最大行数です（画面の幅を超えない範囲で調整されます）。長い文章は行数に収まるよう自動で小さくなります。「保存」で全画面に反映されます。
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() => handleSaveSettings()}
                    className="px-5 py-2.5 rounded-lg bg-amber-200 text-slate-950 text-sm font-semibold hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                  >
                    {savingSettings ? '適用中…' : 'メイン画面に適用'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: QR POSTER */}
          {activeTab === 'qr-admins' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Printable QR Poster */}
              <div className="border border-slate-800 rounded-xl p-6 bg-slate-900/40 text-center print:border-0 print:bg-white print:text-black">
                <h2 className="font-display text-2xl font-semibold text-amber-200 print:text-black">
                  {settings.eventTitle}
                </h2>
                <p className="text-xs text-slate-400 mt-1 mb-6 print:text-neutral-600">
                  スマートフォンのカメラでQRコードを読み取り、新年のメッセージを送りましょう
                </p>

                <div className="inline-block p-4 bg-white rounded-2xl shadow-md">
                  <QRCodeSVG value={submitUrl} size={220} level="H" bgColor="#FFFFFF" fgColor="#111827" />
                </div>

                <p className="mt-4 text-xs font-mono text-slate-400 break-all print:text-neutral-700">
                  {submitUrl}
                </p>

                <div className="mt-6 flex items-center justify-center gap-3 print:hidden">
                  <button
                    type="button"
                    onClick={handleCopySubmitLink}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedLink ? 'コピーしました' : 'リンクをコピー'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-200 text-slate-950 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>QRポスターを印刷</span>
                  </button>
                </div>
              </div>

            </div>
          )}
        </main>
      </div>
    </div>
  );
}
