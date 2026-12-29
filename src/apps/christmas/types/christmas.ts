import type { Timestamp } from 'firebase/firestore';

export type WishStatus = 'pending' | 'approved' | 'rejected';

export type StageThemeId =
  | 'midnight-pine'
  | 'crimson-velvet'
  | 'winter-frost'
  | 'candlelight-ivory';

export type OrbitSpeed = 'slow' | 'gentle' | 'paused';
export type SnowIntensity = 'off' | 'gentle' | 'festive' | 'blizzard';
export type CardStyle = 'editorial' | 'glass' | 'ornament';
export type MusicTrackId = 'jingle-bells' | 'silent-night' | 'we-wish-you' | 'deck-the-halls';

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
  'midnight-pine': {
    id: 'midnight-pine',
    name: 'Midnight Pine',
    description: '冬の夜の松林とシャンパンゴールドの温かな輝き',
    isLight: false,
    bgGradient: 'radial-gradient(ellipse at 50% 38%, #122921 0%, #091511 58%, #040A08 100%)',
    textPrimary: '#FBF8F1',
    textMuted: '#B8C4BC',
    accentColor: '#E8C57B',
    cardBg: 'rgba(13, 30, 24, 0.88)',
    cardBorder: 'rgba(232, 197, 123, 0.28)',
    cardText: '#FBF8F1',
    cardMuted: '#B8C4BC',
    centerpieceBg: 'rgba(10, 23, 19, 0.82)',
    centerpieceBorder: 'rgba(232, 197, 123, 0.34)',
    snowColor: '255, 250, 240',
    backdropOpacity: 0.28,
  },
  'crimson-velvet': {
    id: 'crimson-velvet',
    name: 'Crimson Velvet',
    description: 'クラシックなベルベットレッドと上品な金の輝き',
    isLight: false,
    bgGradient: 'radial-gradient(ellipse at 50% 38%, #340F15 0%, #1B070B 60%, #0D0305 100%)',
    textPrimary: '#FDF7EE',
    textMuted: '#D6B8B8',
    accentColor: '#E9C46A',
    cardBg: 'rgba(38, 12, 17, 0.90)',
    cardBorder: 'rgba(233, 196, 106, 0.30)',
    cardText: '#FDF7EE',
    cardMuted: '#DFC5C5',
    centerpieceBg: 'rgba(29, 8, 12, 0.84)',
    centerpieceBorder: 'rgba(233, 196, 106, 0.36)',
    snowColor: '255, 245, 235',
    backdropOpacity: 0.22,
  },
  'winter-frost': {
    id: 'winter-frost',
    name: 'Winter Frost',
    description: '北欧の深い青の夜と氷雪の銀色の輝き',
    isLight: false,
    bgGradient: 'radial-gradient(ellipse at 50% 38%, #13253B 0%, #0A1422 60%, #050B14 100%)',
    textPrimary: '#F4F8FC',
    textMuted: '#AEBFD4',
    accentColor: '#93C5FD',
    cardBg: 'rgba(15, 29, 48, 0.88)',
    cardBorder: 'rgba(147, 197, 253, 0.28)',
    cardText: '#F4F8FC',
    cardMuted: '#B6C7DC',
    centerpieceBg: 'rgba(12, 24, 40, 0.84)',
    centerpieceBorder: 'rgba(147, 197, 253, 0.34)',
    snowColor: '240, 248, 255',
    backdropOpacity: 0.24,
  },
  'candlelight-ivory': {
    id: 'candlelight-ivory',
    name: 'Candlelight Ivory',
    description: '温かなクリーム色の紙、松の緑のインク、深紅',
    isLight: true,
    bgGradient: 'radial-gradient(ellipse at 50% 40%, #FCF9F2 0%, #F2ECE0 68%, #E6DEC8 100%)',
    textPrimary: '#1A261F',
    textMuted: '#5C645E',
    accentColor: '#991B1B',
    cardBg: 'rgba(255, 253, 249, 0.94)',
    cardBorder: 'rgba(26, 38, 31, 0.14)',
    cardText: '#1A261F',
    cardMuted: '#5C645E',
    centerpieceBg: 'rgba(255, 253, 249, 0.92)',
    centerpieceBorder: 'rgba(153, 27, 27, 0.22)',
    snowColor: '180, 150, 110',
    backdropOpacity: 0.06,
  },
};

export const DEFAULT_STAGE_SETTINGS: StageSettings = {
  eventTitle: 'つながるクリスマスの夜',
  eventSubtitle: 'QRコードを読み取って、想いを込めたメッセージをスクリーンに送ろう',
  theme: 'midnight-pine',
  orbitSpeed: 'slow',
  snowIntensity: 'gentle',
  cardStyle: 'editorial',
  musicEnabled: false,
  musicTrack: 'jingle-bells',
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
  disabledBuiltInIds: [],
  updatedAt: null,
};

export const BOOTSTRAP_ADMIN_EMAIL = 'vudungit92@gmail.com';
