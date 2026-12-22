// The shared music library: a list of public links (e.g. Suno songs) kept in Firestore (`music` collection).
// Everybody reads the list live and streams each song straight from its link, so every screen that opens the
// main screen plays the songs the admin set up. No files are stored by this app; only an admin can edit the list.

import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';

export interface StoredTrack {
  id: string;
  name: string;
  order: number;
  /** Public address of the audio. */
  url: string;
}

const AUDIO_EXT = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba)(\?.*)?$/i;

export class MusicUrlError extends Error {}

/**
 * Turns what the admin pasted into an address that can be played.
 *  - a Suno song page (suno.com/song/<id>) -> its public audio file (cdn1.suno.ai/<id>.mp3)
 *  - a direct audio link (https://…/x.mp3) -> as it is
 */
export function normalizeMusicUrl(input: string): string {
  const raw = input.trim();
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new MusicUrlError('リンクの形式が正しくありません。');
  }
  if (u.protocol !== 'https:') throw new MusicUrlError('https:// で始まるリンクを入力してください。');
  const song = u.href.match(/(?:suno\.com|app\.suno\.ai)\/song\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
  if (song) return `https://cdn1.suno.ai/${song[1].toLowerCase()}.mp3`;
  if (/(^|\.)suno\.(com|ai)$/i.test(u.hostname) && !AUDIO_EXT.test(u.pathname)) {
    throw new MusicUrlError('短縮リンク(/s/…)は使えません。Suno の曲ページのリンク(suno.com/song/…)を入力してください。');
  }
  if (!AUDIO_EXT.test(u.pathname) && !/(^|\.)suno\.ai$/i.test(u.hostname)) {
    throw new MusicUrlError('音声ファイルのリンク(.mp3 など)か、Suno の曲ページのリンクを入力してください。');
  }
  return u.href;
}

/** Resolves if the browser can load the audio from this address (so a dead link is caught before it is saved). */
function checkPlayable(url: string, timeoutMs = 10000): Promise<void> {
  return new Promise((resolve, reject) => {
    const a = new Audio();
    a.preload = 'metadata';
    const done = (ok: boolean) => {
      window.clearTimeout(timer);
      a.removeAttribute('src');
      a.load();
      if (ok) resolve();
      else reject(new MusicUrlError('このリンクの音声を読み込めません。公開されているか、リンクが正しいか確認してください。'));
    };
    const timer = window.setTimeout(() => done(false), timeoutMs);
    a.addEventListener('loadedmetadata', () => done(true));
    a.addEventListener('error', () => done(false));
    a.src = url;
  });
}

// --- live list (one Firestore listener shared by everyone in this tab) ---

let tracks: StoredTrack[] = [];
let ready = false;
let unsubscribe: (() => void) | null = null;
const listeners = new Set<() => void>();
const readyWaiters: Array<() => void> = [];

function ensureListening() {
  if (unsubscribe || typeof window === 'undefined') return;
  const q = query(collection(db, 'music'), orderBy('order'));
  unsubscribe = onSnapshot(
    q,
    (snap) => {
      tracks = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            order: typeof data.order === 'number' ? data.order : 0,
            url: String(data.url ?? ''),
          };
        })
        .filter((t) => t.url.startsWith('https://'));
      ready = true;
      readyWaiters.splice(0).forEach((fn) => fn());
      listeners.forEach((cb) => cb());
    },
    (error) => {
      console.warn('Could not load the music list', error);
      ready = true;
      readyWaiters.splice(0).forEach((fn) => fn());
    },
  );
}

/** Calls `cb` whenever the library changes (here or on any other screen). */
export function onMusicChanged(cb: () => void): () => void {
  listeners.add(cb);
  ensureListening();
  return () => {
    listeners.delete(cb);
  };
}

export async function listTracks(): Promise<StoredTrack[]> {
  ensureListening();
  if (!ready) await new Promise<void>((resolve) => readyWaiters.push(resolve));
  return tracks;
}

// --- admin actions ---

/** Adds a song by its public link. Throws MusicUrlError with a Japanese message when the link cannot be used. */
export async function addTrackByUrl(input: string, name: string): Promise<void> {
  const url = normalizeMusicUrl(input);
  const existing = await listTracks();
  if (existing.some((t) => t.url === url)) throw new MusicUrlError('この曲はすでに追加されています。');
  await checkPlayable(url);
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const order = existing.reduce((m, t) => Math.max(m, t.order), -1) + 1;
  const fallback = `Suno ${url.split('/').pop()?.slice(0, 8) ?? ''}`.trim();
  await setDoc(doc(db, 'music', id), {
    name: (name.trim() || fallback).slice(0, 120),
    url,
    order,
    createdAt: serverTimestamp(),
  });
}

export async function removeTrack(id: string): Promise<void> {
  await deleteDoc(doc(db, 'music', id));
}

export async function moveTrack(id: string, delta: -1 | 1): Promise<void> {
  const list = await listTracks();
  const i = list.findIndex((t) => t.id === id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= list.length) return;
  const a = list[i];
  const b = list[j];
  await Promise.all([
    updateDoc(doc(db, 'music', a.id), { order: b.order }),
    updateDoc(doc(db, 'music', b.id), { order: a.order }),
  ]);
}
