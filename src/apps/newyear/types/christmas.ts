import type { Timestamp } from 'firebase/firestore';

export type WishKind = 'wish' | 'thanks' | 'otoshidama';
export type FortuneId = 'daikichi' | 'chukichi' | 'kichi' | 'shokichi';

export type WishStatus = 'pending' | 'approved' | 'rejected';

export type StageThemeId =
  | 'hatsuhinode'
  | 'shu-gold'
  | 'sakura-haru'
  | 'shiro-ume';

export type OrbitSpeed = 'slow' | 'gentle' | 'paused';
export type SnowIntensity = 'off' | 'gentle' | 'festive' | 'blizzard';
export type CardStyle = 'editorial' | 'glass' | 'ornament';
export type MusicTrackId = 'sakura' | 'haru-no-umi' | 'oshogatsu' | 'asahi';

export const VALIDATION_LIMITS = {
  AUTHOR_MIN: 1,
  AUTHOR_MAX: 40,
  MESSAGE_MIN: 2,
  MESSAGE_MAX: 180,
  SHAPE_ID_MAX: 64,
  SHAPE_ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  SHAPE_LABEL_MAX: 48,
  HEX_COLOR_PATTERN: /^#[0-9a-fA-F]{6}$/,
  ICON_LABEL_MAX: 32,
  SVG_MARKUP_MAX: 16000,
  IMAGE_URL_MAX: 40000,
  WISH_IMAGE_MAX: 300000,
  EVENT_TITLE_MAX: 80,
  EVENT_SUBTITLE_MAX: 140,
  DISABLED_BUILT_IN_MAX: 30,
} as const;

export interface Wish {
  id: string;
  authorName: string;
  message: string;
  shapeId: string;
  shapeLabel: string;
  accentColor: string;
  /** Optional transparent PNG/WebP (data URL): the sticker together with the guest's brush strokes. */
  imageData?: string;
  /** How the wish appears on the main screen (sender's choice). */
  entrance?: 'zoom' | 'drop' | 'fireworks';
  /** Decorative border of the message card. */
  frame?: import('../lib/wishStyle').FrameId;
  /** What the card is: a new-year wish (default), a thank-you to a colleague, or an otoshidama envelope. */
  kind?: WishKind;
  /** Recipient of a thank-you / otoshidama. */
  toName?: string;
  /** The one kanji the sender chose for the year (一年の抱負). */
  kanji?: string;
  /** Omikuji result drawn when the sticker was picked. */
  fortune?: FortuneId;
  /** Number of ❤ viewers gave this wish. */
  hearts?: number;
  status: WishStatus;
  pinned: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CustomIcon {
  id: string;
  label: string;
  kind: 'svg' | 'image';
  svgMarkup: string;
  imageUrl: string;
  accentColor: string;
  active: boolean;
  createdBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface StageSettings {
  eventTitle: string;
  eventSubtitle: string;
  theme: StageThemeId;
  orbitSpeed: OrbitSpeed;
  snowIntensity: SnowIntensity;
  cardStyle: CardStyle;
  musicEnabled: boolean;
  musicTrack: MusicTrackId;
  autoApprove: boolean;
  showQrCode: boolean;
  /** Let guests send a photo (自撮りで作る). Off by default. */
  allowPhotoUpload: boolean;
  /** Size of the QR block on the main screen, 0.5–2.5 (1 = normal). */
  qrScale: number;
  /** Font size multiplier of the wish text on the main screen, 0.5–2 (1 = normal). */
  messageFontScale: number;
  /** Most lines the wish text may use on the main screen, 1–5 (text shrinks to fit). */
  messageLines: number;
  /** Width multiplier of the wish card on the main screen, 0.5–2 (1 = normal). */
  messageBoxScale: number;
  /** Sticker size on the main screen (0.5-2), set with the on-screen buttons. */
  iconScale: number;
  /** Sticker movement speed (0.2-4), set with the on-screen buttons. */
  iconSpeed: number;
  /** Countdown text size in px (12-80), set with the on-screen buttons. */
  countdownSize: number;
  /** Music paused on every screen. */
  musicOff: boolean;
  /** How springy sticker collisions are, 0.5–1.5 (1 = normal). */
  stickerBounce: number;
  /** Switch カラーテーマ by time of day (see THEME_SCHEDULE). When on, `theme` is ignored. */
  themeAuto: boolean;
  /** Size of the lanterns along the top, 0.5–2 (1 = normal). */
  lanternScale: number;
  /** Sway speed of the lanterns, 0–3 (1 = normal, 0 = still). */
  lanternSpeed: number;
  /** Moment the new year starts (ISO 8601 with offset). Empty = no countdown. */
  newYearAt: string;
  disabledBuiltInIds: string[];
  updatedAt: Timestamp | null;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  role: 'admin';
  addedAt: Timestamp | null;
}

export interface ShapeOption {
  id: string;
  label: string;
  accentColor: string;
  source: 'builtin' | 'custom';
  customIcon?: CustomIcon;
  active: boolean;
}

export interface ThemeTokens {
  id: StageThemeId;
  name: string;
  description: string;
  isLight: boolean;
  bgGradient: string;
  textPrimary: string;
  textMuted: string;
  accentColor: string;
  cardBg: string;
  cardBorder: string;
  cardText: string;
  cardMuted: string;
  centerpieceBg: string;
  centerpieceBorder: string;
  snowColor: string;
  backdropOpacity: number;
}

export const STAGE_THEMES: Record<StageThemeId, ThemeTokens> = {
  hatsuhinode: {
    id: 'hatsuhinode',
    name: '初日の出',
    description: '夜明け前の藍色の空と、昇る朝日の金色の輝き',
    isLight: false,
    bgGradient: 'radial-gradient(ellipse at 50% 38%, #2b4c7e 0%, #1a3157 60%, #0c1a38 100%)',
    textPrimary: '#FFF9EC',
    textMuted: '#B8C4D8',
    accentColor: '#F6B93B',
    cardBg: 'rgba(12, 26, 56, 0.88)',
    cardBorder: 'rgba(246, 217, 138, 0.3)',
    cardText: '#FFF9EC',
    cardMuted: '#B8C4D8',
    centerpieceBg: 'rgba(10, 22, 48, 0.84)',
    centerpieceBorder: 'rgba(246, 217, 138, 0.36)',
    snowColor: '255, 214, 140',
    backdropOpacity: 0.26,
  },
  'shu-gold': {
    id: 'shu-gold',
    name: '朱と金',
    description: 'お正月らしい朱色の背景と上品な金の輝き',
    isLight: false,
    bgGradient: 'radial-gradient(ellipse at 50% 38%, #a3231f 0%, #7e1a1d 60%, #4a0f12 100%)',
    textPrimary: '#FFF7EE',
    textMuted: '#E8C8C0',
    accentColor: '#F5C26B',
    cardBg: 'rgba(60, 10, 16, 0.9)',
    cardBorder: 'rgba(243, 217, 164, 0.32)',
    cardText: '#FFF7EE',
    cardMuted: '#E8C8C0',
    centerpieceBg: 'rgba(52, 8, 14, 0.84)',
    centerpieceBorder: 'rgba(243, 217, 164, 0.38)',
    snowColor: '255, 226, 160',
    backdropOpacity: 0.22,
  },
  'sakura-haru': {
    id: 'sakura-haru',
    name: '桜',
    description: 'ひと足早い春。やわらかな桜色と舞い散る花びら',
    isLight: false,
    bgGradient: 'radial-gradient(ellipse at 50% 38%, #e58aa9 0%, #cf6f93 60%, #a84c70 100%)',
    textPrimary: '#FFFAFC',
    textMuted: '#F5D3E0',
    accentColor: '#FFE0EA',
    cardBg: 'rgba(94, 28, 60, 0.88)',
    cardBorder: 'rgba(255, 208, 224, 0.34)',
    cardText: '#FFF4F8',
    cardMuted: '#F0CFDC',
    centerpieceBg: 'rgba(84, 24, 54, 0.84)',
    centerpieceBorder: 'rgba(255, 208, 224, 0.4)',
    snowColor: '255, 192, 214',
    backdropOpacity: 0.2,
  },
  'shiro-ume': {
    id: 'shiro-ume',
    name: '白梅',
    description: '和紙のような生成り色に、朱色のアクセント',
    isLight: true,
    bgGradient: 'radial-gradient(ellipse at 50% 40%, #fffdf7 0%, #f8efe4 68%, #efe2cf 100%)',
    textPrimary: '#3B1A1A',
    textMuted: '#7A5C5C',
    accentColor: '#C8302B',
    cardBg: 'rgba(255, 253, 249, 0.94)',
    cardBorder: 'rgba(59, 26, 26, 0.14)',
    cardText: '#3B1A1A',
    cardMuted: '#7A5C5C',
    centerpieceBg: 'rgba(255, 253, 249, 0.92)',
    centerpieceBorder: 'rgba(200, 48, 43, 0.22)',
    snowColor: '236, 150, 176',
    backdropOpacity: 0.06,
  },
};

export const DEFAULT_STAGE_SETTINGS: StageSettings = {
  eventTitle: '新年の願い事ウォール 2027',
  eventSubtitle: 'QRコードを読み取って、新年の願い事・ありがとう・お年玉を絵馬にして飾ろう',
  theme: 'shu-gold',
  orbitSpeed: 'slow',
  snowIntensity: 'gentle',
  cardStyle: 'editorial',
  musicEnabled: false,
  musicTrack: 'sakura',
  autoApprove: false,
  showQrCode: true,
  allowPhotoUpload: false,
  qrScale: 1,
  messageFontScale: 1,
  messageLines: 2,
  messageBoxScale: 1,
  iconScale: 0.8,
  iconSpeed: 0.2,
  countdownSize: 30,
  musicOff: false,
  stickerBounce: 1,
  themeAuto: true,
  lanternScale: 1,
  lanternSpeed: 1,
  newYearAt: '2027-01-01T00:00:00+09:00',
  disabledBuiltInIds: [],
  updatedAt: null,
};

