// The shared music library.
//
//  - the list of songs (name, order, size) lives in Firestore (`music` collection): everybody reads it live,
//    only an admin can change it;
//  - the audio files live in Cloudflare R2, behind the Worker in worker/index.js (`/api/music/:id`):
//    anyone can stream them, only an admin can upload / delete.
// So every screen that opens the main screen plays the songs the admin set up.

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
import { auth, db } from './firebase';

export interface StoredTrack {
  id: string;
  name: string;
  order: number;
  size: number;
  type: string;
  /** Where the file is streamed from. */
  url: string;
}

export const MAX_TRACK_BYTES = 60 * 1024 * 1024;

/**
 * Base address of the Worker that serves /api/music. Empty = same origin (the Cloudflare site itself).
 * When the page is hosted elsewhere (e.g. AWS Amplify) set VITE_MUSIC_API_URL to the Cloudflare address.
 */
const API_BASE: string = (() => {
  const configured = (import.meta.env.VITE_MUSIC_API_URL as string | undefined)?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  // On localhost, fall back to the live Worker so the library can be tried in development.
  if (typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) {
    return 'https://merry-christmas.vudungit92.workers.dev';
  }
  return '';
})();

const trackUrl = (id: string) => `${API_BASE}/api/ny-music/${id}`;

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
      tracks = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          order: typeof data.order === 'number' ? data.order : 0,
          size: typeof data.size === 'number' ? data.size : 0,
          type: String(data.type ?? 'audio/mpeg'),
          url: trackUrl(d.id),
        };
      });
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

async function authHeader(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) throw new Error('not signed in');
  return { Authorization: `Bearer ${await user.getIdToken()}` };
}

const isAudioFile = (file: File) =>
  file.type.startsWith('audio/') || /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba|webm)$/i.test(file.name);

const guessType = (file: File) => {
  if (file.type.startsWith('audio/')) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase();
  const map: Record<string, string> = {
    mp3: 'audio/mpeg',
    m4a: 'audio/mp4',
    aac: 'audio/aac',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    oga: 'audio/ogg',
    opus: 'audio/ogg',
    flac: 'audio/flac',
    weba: 'audio/webm',
    webm: 'audio/webm',
  };
  return (ext && map[ext]) || 'audio/mpeg';
};

/** Uploads songs to R2 and adds them to the list. Admin only. */
export async function addTracks(files: File[]): Promise<{ added: number; skipped: string[]; failed: string[] }> {
  const existing = await listTracks();
  let order = existing.reduce((m, t) => Math.max(m, t.order), -1) + 1;
  const skipped: string[] = [];
  const failed: string[] = [];
  let added = 0;
  for (const file of files) {
    if (!isAudioFile(file) || file.size === 0 || file.size > MAX_TRACK_BYTES) {
      skipped.push(file.name);
      continue;
    }
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const type = guessType(file);
    try {
      const res = await fetch(trackUrl(id), {
        method: 'PUT',
        headers: { ...(await authHeader()), 'Content-Type': type },
        body: file,
      });
      if (!res.ok) throw new Error(`upload failed (${res.status})`);
      await setDoc(doc(db, 'music', id), {
        name: file.name.replace(/\.[^.]+$/, '').slice(0, 120) || 'track',
        order: order++,
        size: file.size,
        type,
        createdAt: serverTimestamp(),
      });
      added++;
    } catch (error) {
      console.warn('Could not add', file.name, error);
      failed.push(file.name);
    }
  }
  return { added, skipped, failed };
}

export async function removeTrack(id: string): Promise<void> {
  await deleteDoc(doc(db, 'music', id));
  try {
    await fetch(trackUrl(id), { method: 'DELETE', headers: await authHeader() });
  } catch (error) {
    console.warn('The song was removed from the list, but its file could not be deleted from R2', error);
  }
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
