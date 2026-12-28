import { useCallback, useEffect, useRef, useState } from 'react';
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Wish } from '../types/christmas';
import { docToWish } from './useEventData';

export const WISH_PAGE_SIZE = 20;

interface PageData {
  wishes: Wish[];
  /** Cursor for the next page. */
  last: QueryDocumentSnapshot | null;
  hasNext: boolean;
}

/**
 * Server-side pagination of the wish list (20 per page), with an optional search on the sender's name (prefix match).
 *
 * Keeps API traffic to the minimum:
 *  - one `getDocs` per page, no realtime listener;
 *  - each query asks for 21 documents, so "is there a next page?" needs no extra count request;
 *  - pages already visited are cached per search term: going back, or repeating a search, costs nothing;
 *  - a page that is already loading is never requested twice.
 * A vote made on this screen is applied to the cached copy, so no refetch is needed to show it.
 */
export function useWishPages() {
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [, force] = useState(0);
  const cache = useRef(new Map<string, PageData[]>());
  const inflight = useRef(new Set<string>());

  useEffect(() => {
    let pages = cache.current.get(term);
    if (!pages) {
      pages = [];
      cache.current.set(term, pages);
    }
    if (pages[page]) return; // cached: no request at all
    const prev = page > 0 ? pages[page - 1] : null;
    if (page > 0 && !prev) return; // a page is only reachable through the previous one
    const key = `${term}|${page}`;
    if (inflight.current.has(key)) return;
    inflight.current.add(key);
    setError(null);

    const col = collection(db, 'wishes');
    const cursor = prev?.last ? [startAfter(prev.last)] : [];
    const q = term
      ? query(
          col,
          orderBy('authorName'),
          where('authorName', '>=', term),
          where('authorName', '<=', term + '\uf8ff'),
          limit(WISH_PAGE_SIZE + 1),
          ...cursor,
        )
      : query(col, orderBy('createdAt', 'desc'), limit(WISH_PAGE_SIZE + 1), ...cursor);

    const target = pages;
    getDocs(q)
      .then((snap) => {
        const docs = snap.docs.slice(0, WISH_PAGE_SIZE);
        target[page] = {
          wishes: docs.map(docToWish),
          last: docs[docs.length - 1] ?? null,
          hasNext: snap.docs.length > WISH_PAGE_SIZE,
        };
      })
      .catch((e) => {
        console.warn('Could not load wishes', e);
        setError('読み込めませんでした。しばらくしてからもう一度お試しください。');
      })
      .finally(() => {
        inflight.current.delete(key);
        force((n) => n + 1);
      });
  }, [term, page, nonce]);

  const current = cache.current.get(term)?.[page];

  const search = useCallback((t: string) => {
    setTerm((old) => (old === t ? old : t));
    setPage(0);
  }, []);

  /** Throws the cache away and reloads the current page (only when the user asks for it). */
  const refresh = useCallback(() => {
    cache.current.clear();
    setPage(0);
    setNonce((n) => n + 1);
  }, []);

  /** Shows a ❤ the user just gave without asking the server again. */
  const bumpHeart = useCallback((id: string) => {
    for (const pages of cache.current.values()) {
      for (const p of pages) {
        const i = p?.wishes.findIndex((w) => w.id === id) ?? -1;
        if (p && i >= 0) p.wishes[i] = { ...p.wishes[i], hearts: (p.wishes[i].hearts ?? 0) + 1 };
      }
    }
    force((n) => n + 1);
  }, []);

  /** Applies a change made on this screen (pin, ...) to the cached copy, so no refetch is needed. */
  const patchWish = useCallback((id: string, patch: Partial<Wish>) => {
    for (const pages of cache.current.values()) {
      for (const p of pages) {
        const i = p?.wishes.findIndex((w) => w.id === id) ?? -1;
        if (p && i >= 0) p.wishes[i] = { ...p.wishes[i], ...patch };
      }
    }
    force((n) => n + 1);
  }, []);

  /** Drops a deleted wish from the cached pages (the cursors stay valid). */
  const removeWish = useCallback((id: string) => {
    for (const pages of cache.current.values()) {
      for (const p of pages) {
        if (p) p.wishes = p.wishes.filter((w) => w.id !== id);
      }
    }
    force((n) => n + 1);
  }, []);

  return {
    wishes: current?.wishes ?? [],
    loading: !current && !error,
    error,
    page,
    term,
    hasPrev: page > 0,
    hasNext: current?.hasNext ?? false,
    next: useCallback(() => setPage((p) => p + 1), []),
    prev: useCallback(() => setPage((p) => Math.max(0, p - 1)), []),
    search,
    refresh,
    bumpHeart,
    patchWish,
    removeWish,
  };
}
