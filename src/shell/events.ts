export type EventId = 'christmas' | 'newyear';

export const EVENTS: Record<EventId, { id: EventId; name: string; sub: string; title: string; description: string; emoji: string; accent: string }> = {
  christmas: {
    id: 'christmas',
    name: 'Merry Christmas',
    sub: 'クリスマス・メッセージウォール',
    title: 'Noel Wish Wall — リアルタイム クリスマスメッセージウォール',
    description:
      'QRコードを読み取り、クリスマスのアイコンを選んでメッセージを送ると、雪のエフェクトやクリスマス音楽とともにイベント画面にリアルタイム表示されます。',
    emoji: '🎄',
    accent: '#16a34a',
  },
  newyear: {
    id: 'newyear',
    name: 'Happy New Year',
    sub: '新年の願い事ウォール',
    title: '新年の願い事ウォール — Happy New Year',
    description: 'QRコードから新年の願い事・ありがとう・お年玉を送ると、絵馬となって会場の大画面に飾られます。',
    emoji: '🎍',
    accent: '#dc2626',
  },
};

export const isEventId = (v: unknown): v is EventId => v === 'christmas' || v === 'newyear';

const CACHE_KEY = 'app-active-event';

/** `?event=newyear` shows that event on this tab only (to set one up while the other is live). */
export function readEventOverride(): EventId | null {
  if (typeof window === 'undefined') return null;
  const v = new URLSearchParams(window.location.search).get('event');
  return isEventId(v) ? v : null;
}

export function readCachedEvent(): EventId | null {
  try {
    const v = window.localStorage.getItem(CACHE_KEY);
    return isEventId(v) ? v : null;
  } catch {
    return null;
  }
}

export function cacheEvent(id: EventId) {
  try {
    window.localStorage.setItem(CACHE_KEY, id);
  } catch {
    /* private mode */
  }
}
