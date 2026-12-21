import { useEffect, useState } from 'react';
import { addWishHeart } from '../hooks/useEventData';

/** Every device may vote (❤) at most this many times in total, each time for a different wish. */
export const MAX_VOTES = 2;

const DEVICE_KEY = 'noel-device-id';
const VOTES_KEY = 'noel-votes-v1';
const CHANGE_EVENT = 'noel-votes-changed';

function newId(): string {
  try {
    if (crypto?.randomUUID) return crypto.randomUUID();
  } catch {
    // fall through
  }
  return `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** A random code stored on this device (browser). It identifies the device, not the person. */
export function getDeviceId(): string {
  try {
    let id = window.localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = newId();
      window.localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return 'unknown-device';
  }
}

/** Wish ids this device has voted for (also picks up the older per-wish "noel-liked-" flags). */
export function getVotedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(VOTES_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    const ids = Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
    if (!raw) {
      // Migrate hearts given before the 2-vote limit existed.
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k?.startsWith('noel-liked-')) ids.push(k.slice('noel-liked-'.length));
      }
    }
    return Array.from(new Set(ids));
  } catch {
    return [];
  }
}

export function votesLeft(): number {
  return Math.max(0, MAX_VOTES - getVotedIds().length);
}

export function hasVoted(wishId: string): boolean {
  return getVotedIds().includes(wishId);
}

/** Records the vote on this device, then adds the ❤ in Firestore. Returns false when not allowed. */
export function castVote(wishId: string): boolean {
  getDeviceId();
  const ids = getVotedIds();
  if (ids.includes(wishId) || ids.length >= MAX_VOTES) return false;
  try {
    window.localStorage.setItem(VOTES_KEY, JSON.stringify([...ids, wishId]));
    window.localStorage.setItem(`noel-liked-${wishId}`, '1');
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  void addWishHeart(wishId);
  return true;
}

/** Re-renders when this device's votes change (this tab or another one). */
export function useVotes() {
  const [, setN] = useState(0);
  useEffect(() => {
    const on = () => setN((n) => n + 1);
    window.addEventListener(CHANGE_EVENT, on);
    window.addEventListener('storage', on);
    return () => {
      window.removeEventListener(CHANGE_EVENT, on);
      window.removeEventListener('storage', on);
    };
  }, []);
  const ids = getVotedIds();
  return { votedIds: ids, left: Math.max(0, MAX_VOTES - ids.length), max: MAX_VOTES };
}
