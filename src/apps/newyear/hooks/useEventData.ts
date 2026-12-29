import { useCallback, useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { isEntrance, isFortune, isFrame, normalizeMessage, type Entrance, type FrameId } from '../lib/wishStyle';
import { db, ensureVoter, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_STAGE_SETTINGS,
  VALIDATION_LIMITS,
  type CustomIcon,
  type FortuneId,
  type WishKind,
  type StageSettings,
  type Wish,
  type WishStatus,
} from '../types/christmas';

export function useStageSettings() {
  const [settings, setSettings] = useState<StageSettings>(DEFAULT_STAGE_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const settingsRef = doc(db, 'settings', 'main');
    const unsub = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<StageSettings>;
          setSettings({
            ...DEFAULT_STAGE_SETTINGS,
            ...data,
            disabledBuiltInIds: Array.isArray(data.disabledBuiltInIds)
              ? data.disabledBuiltInIds
              : [],
          });
        } else {
          setSettings(DEFAULT_STAGE_SETTINGS);
        }
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'settings/main');
      },
    );
    return unsub;
  }, []);

  return { settings, loading };
}

export function useCustomIcons(adminMode: boolean) {
  const [icons, setIcons] = useState<CustomIcon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const path = 'icons';
    const q = adminMode
      ? query(collection(db, path), limit(60))
      : query(collection(db, path), where('active', '==', true), limit(60));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: CustomIcon[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            label: String(data.label ?? ''),
            kind: data.kind === 'image' ? 'image' : 'svg',
            svgMarkup: String(data.svgMarkup ?? ''),
            imageUrl: String(data.imageUrl ?? ''),
            accentColor: String(data.accentColor ?? '#E8C57B'),
            active: Boolean(data.active),
            createdBy: String(data.createdBy ?? ''),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        list.sort((a, b) => {
          const tA = a.createdAt?.toMillis() ?? 0;
          const tB = b.createdAt?.toMillis() ?? 0;
          return tB - tA;
        });
        setIcons(list);
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsub;
  }, [adminMode]);

  return { icons, loading };
}

/** Firestore wish document -> Wish (public, approved shape). */
export function docToWish(d: { id: string; data: () => Record<string, unknown> }): Wish {
  const data = d.data();
  return {
    id: d.id,
    authorName: String(data.authorName ?? ''),
    message: String(data.message ?? ''),
    shapeId: String(data.shapeId ?? 'hitsuji'),
    shapeLabel: String(data.shapeLabel ?? ''),
    accentColor: String(data.accentColor ?? '#E8C57B'),
    imageData: typeof data.imageData === 'string' ? data.imageData : undefined,
    entrance: isEntrance(data.entrance) ? data.entrance : undefined,
    frame: isFrame(data.frame) ? data.frame : undefined,
    kind: data.kind === 'thanks' || data.kind === 'otoshidama' ? data.kind : undefined,
    toName: typeof data.toName === 'string' && data.toName ? data.toName : undefined,
    kanji: typeof data.kanji === 'string' && data.kanji ? data.kanji : undefined,
    fortune: isFortune(data.fortune) ? data.fortune : undefined,
    hearts: typeof data.hearts === 'number' ? data.hearts : undefined,
    status: 'approved',
    pinned: Boolean(data.pinned),
    createdAt: (data.createdAt as Wish['createdAt']) ?? null,
    updatedAt: (data.updatedAt as Wish['updatedAt']) ?? null,
  };
}

/** Every wish, newest first, kept live. There is no cap: the main screen shrinks the icons instead. */
export function useApprovedWishes(enabled = true) {
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    const path = 'wishes';
    const q = query(collection(db, path), orderBy('createdAt', 'desc'));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Wish[] = snap.docs.map(docToWish);
        list.sort((a, b) => {
          const tA = a.createdAt?.toMillis() ?? 0;
          const tB = b.createdAt?.toMillis() ?? 0;
          return tB - tA;
        });
        setWishes(list);
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsub;
  }, [enabled]);

  return { wishes, loading };
}

/**
 * The most-liked wishes of ALL time (more than the 10 shown, to make up for switched-off icons), straight from the server: a query ordered by hearts,
 * so the ranking never depends on how many wishes the main screen holds.
 */
export function useTopWishes(enabled = true) {
  const [wishes, setWishes] = useState<Wish[]>([]);

  useEffect(() => {
    if (!enabled) return;
    const q = query(collection(db, 'wishes'), orderBy('hearts', 'desc'), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => setWishes(snap.docs.map((d) => docToWish(d)).filter((w) => (w.hearts ?? 0) > 0)),
      (error) => console.warn('Could not load the ranking', error),
    );
    return unsub;
  }, [enabled]);

  return wishes;
}

/** Server-side counts (no documents are downloaded): all wishes and pinned wishes. */
export function useWishCounts() {
  const [counts, setCounts] = useState<{ total: number; pinned: number } | null>(null);
  const reload = useCallback(() => {
    const col = collection(db, 'wishes');
    Promise.all([getCountFromServer(col), getCountFromServer(query(col, where('pinned', '==', true)))])
      .then(([all, pinned]) => setCounts({ total: all.data().count, pinned: pinned.data().count }))
      .catch((e) => console.warn('Could not count wishes', e));
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { counts, reload };
}

// --- Validated Mutations ---

export async function submitGuestWish(input: {
  authorName: string;
  message: string;
  shapeId: string;
  shapeLabel: string;
  accentColor: string;
  imageData?: string;
  entrance?: Entrance;
  frame?: FrameId;
  kind?: WishKind;
  toName?: string;
  kanji?: string;
  fortune?: FortuneId;
}): Promise<string> {
  const authorName = input.authorName.trim().slice(0, VALIDATION_LIMITS.AUTHOR_MAX);
  const message = normalizeMessage(input.message).slice(0, VALIDATION_LIMITS.MESSAGE_MAX);
  const shapeId = VALIDATION_LIMITS.SHAPE_ID_PATTERN.test(input.shapeId)
    ? input.shapeId.slice(0, VALIDATION_LIMITS.SHAPE_ID_MAX)
    : 'hitsuji';
  const shapeLabel = (input.shapeLabel.trim() || 'ひつじ').slice(
    0,
    VALIDATION_LIMITS.SHAPE_LABEL_MAX,
  );
  const accentColor = VALIDATION_LIMITS.HEX_COLOR_PATTERN.test(input.accentColor)
    ? input.accentColor
    : '#E8C57B';

  if (authorName.length < VALIDATION_LIMITS.AUTHOR_MIN) {
    throw new Error('お名前を入力してください。');
  }
  if (message.length < VALIDATION_LIMITS.MESSAGE_MIN) {
    throw new Error('メッセージは2文字以上入力してください。');
  }

  const path = 'wishes';
  try {
    const imageData =
      input.imageData &&
      input.imageData.length <= VALIDATION_LIMITS.WISH_IMAGE_MAX &&
      /^data:image\/(png|webp);base64,/.test(input.imageData)
        ? input.imageData
        : null;
    const base = {
      authorName,
      message,
      shapeId,
      shapeLabel,
      accentColor,
      ...(imageData ? { imageData } : {}),
      status: 'approved',
      pinned: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const extras = {
      ...(input.entrance && input.entrance !== 'zoom' ? { entrance: input.entrance } : {}),
      ...(input.frame && input.frame !== 'none' ? { frame: input.frame } : {}),
      ...(input.kind && input.kind !== 'wish' ? { kind: input.kind } : {}),
      ...(input.toName?.trim() ? { toName: input.toName.trim().slice(0, VALIDATION_LIMITS.AUTHOR_MAX) } : {}),
      ...(input.kanji?.trim() ? { kanji: Array.from(input.kanji.trim())[0] } : {}),
      ...(input.fortune ? { fortune: input.fortune } : {}),
    };
    try {
      const docRef = await addDoc(collection(db, path), { ...base, ...extras });
      return docRef.id;
    } catch (err) {
      // Rules that predate the entrance / frame fields reject them: still deliver the wish itself.
      if (Object.keys(extras).length === 0 || !/permission/i.test(String((err as Error)?.message))) throw err;
      console.warn('Wish style rejected; publish the latest firestore.rules. Sending without it.');
      const docRef = await addDoc(collection(db, path), base);
      return docRef.id;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * A viewer's ❤ for a wish (+1). The vote is written as wishes/{id}/votes/{uid} in the same batch as the counter,
 * and the rules only accept the +1 together with a new vote document, so one identity can vote once per wish.
 * 'duplicate' = this identity already voted; 'failed' = nothing was saved (rules not published, Anonymous sign-in off, offline).
 */
export async function addWishHeart(wishId: string): Promise<'ok' | 'duplicate' | 'failed'> {
  let uid = '';
  try {
    uid = (await ensureVoter()).uid;
    const batch = writeBatch(db);
    batch.set(doc(db, 'wishes', wishId, 'votes', uid), { createdAt: serverTimestamp() });
    batch.update(doc(db, 'wishes', wishId), { hearts: increment(1) });
    await batch.commit();
    return 'ok';
  } catch (error) {
    console.warn('Could not save the heart', error);
    if (uid) {
      try {
        const mine = await getDoc(doc(db, 'wishes', wishId, 'votes', uid));
        if (mine.exists()) return 'duplicate';
      } catch {
        // can't tell: treat as a failure
      }
    }
    return 'failed';
  }
}

export async function updateWishModeration(
  wish: Wish,
  updates: Partial<Pick<Wish, 'status' | 'pinned' | 'message' | 'authorName'>>,
) {
  const path = `wishes/${wish.id}`;
  try {
    await updateDoc(doc(db, 'wishes', wish.id), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWishById(wishId: string) {
  const path = `wishes/${wishId}`;
  try {
    await deleteDoc(doc(db, 'wishes', wishId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveStageSettings(next: Omit<StageSettings, 'updatedAt'>) {
  const path = 'settings/main';
  const payload = {
    eventTitle:
      next.eventTitle.trim().slice(0, VALIDATION_LIMITS.EVENT_TITLE_MAX) ||
      DEFAULT_STAGE_SETTINGS.eventTitle,
    eventSubtitle: next.eventSubtitle.trim().slice(0, VALIDATION_LIMITS.EVENT_SUBTITLE_MAX),
    theme: next.theme,
    orbitSpeed: next.orbitSpeed,
    snowIntensity: next.snowIntensity,
    cardStyle: next.cardStyle,
    musicEnabled: Boolean(next.musicEnabled),
    musicTrack: next.musicTrack,
    autoApprove: true,
    showQrCode: Boolean(next.showQrCode),
    allowPhotoUpload: Boolean(next.allowPhotoUpload),
    qrScale: Math.round(Math.min(2.5, Math.max(0.5, Number(next.qrScale) || 1)) * 100) / 100,
    messageFontScale: Math.round(Math.min(2, Math.max(0.5, Number(next.messageFontScale) || 1)) * 100) / 100,
    messageBoxScale: Math.round(Math.min(2, Math.max(0.5, Number(next.messageBoxScale) || 1)) * 100) / 100,
    iconScale: Math.round(Math.min(2, Math.max(0.5, Number(next.iconScale) || 0.8)) * 100) / 100,
    iconSpeed: Math.round(Math.min(4, Math.max(0.2, Number(next.iconSpeed) || 0.2)) * 100) / 100,
    countdownSize: Math.round(Math.min(80, Math.max(12, Number(next.countdownSize) || 30))),
    musicOff: Boolean(next.musicOff),
    stickerBounce: Math.round(Math.min(1.5, Math.max(0.5, Number(next.stickerBounce) || 1)) * 100) / 100,
    themeAuto: next.themeAuto !== false,
    lanternScale: Math.round(Math.min(2, Math.max(0.5, Number(next.lanternScale) || 1)) * 100) / 100,
    lanternSpeed: Math.round(Math.min(3, Math.max(0, Number.isFinite(Number(next.lanternSpeed)) ? Number(next.lanternSpeed) : 1)) * 100) / 100,
    newYearAt: String(next.newYearAt ?? '').trim().slice(0, 40),
    messageLines: Math.round(Math.min(5, Math.max(1, Number(next.messageLines) || 2))),
    disabledBuiltInIds: next.disabledBuiltInIds.slice(0, VALIDATION_LIMITS.DISABLED_BUILT_IN_MAX),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'settings', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCustomIcon(input: {
  label: string;
  kind: 'svg' | 'image';
  svgMarkup: string;
  imageUrl: string;
  accentColor: string;
  uid: string;
}) {
  const path = 'icons';
  const label = input.label.trim().slice(0, VALIDATION_LIMITS.ICON_LABEL_MAX);
  if (!label) throw new Error('アイコン名を入力してください。');

  const accentColor = VALIDATION_LIMITS.HEX_COLOR_PATTERN.test(input.accentColor)
    ? input.accentColor
    : '#E8C57B';

  try {
    await addDoc(collection(db, 'icons'), {
      label,
      kind: input.kind,
      svgMarkup: input.kind === 'svg' ? input.svgMarkup.slice(0, VALIDATION_LIMITS.SVG_MARKUP_MAX) : '',
      imageUrl: input.kind === 'image' ? input.imageUrl.slice(0, VALIDATION_LIMITS.IMAGE_URL_MAX) : '',
      accentColor,
      active: true,
      createdBy: input.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleCustomIconActive(icon: CustomIcon) {
  const path = `icons/${icon.id}`;
  try {
    await updateDoc(doc(db, 'icons', icon.id), {
      active: !icon.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomIcon(iconId: string) {
  const path = `icons/${iconId}`;
  try {
    await deleteDoc(doc(db, 'icons', iconId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
