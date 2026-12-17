// Imported music files, stored in this browser's IndexedDB (no server, no Firestore size limit).
// The playlist is therefore per browser: import the songs in the browser that runs the main screen.

export interface StoredTrack {
  id: string;
  name: string;
  order: number;
  size: number;
  type: string;
  blob: Blob;
}

const DB_NAME = 'noel-wish-wall-music';
const STORE = 'tracks';
const CHANNEL = 'noel-music-changed';
export const MUSIC_CHANGED_EVENT = 'noel-music-changed';
export const MAX_TRACK_BYTES = 60 * 1024 * 1024;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(req ? (req.result as T) : undefined);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}

function notifyChanged() {
  window.dispatchEvent(new Event(MUSIC_CHANGED_EVENT));
  try {
    const bc = new BroadcastChannel(CHANNEL);
    bc.postMessage('changed');
    bc.close();
  } catch {
    // BroadcastChannel is optional.
  }
}

/** Calls `cb` whenever the library changes in this tab or in another tab of the same browser. */
export function onMusicChanged(cb: () => void): () => void {
  window.addEventListener(MUSIC_CHANGED_EVENT, cb);
  let bc: BroadcastChannel | null = null;
  try {
    bc = new BroadcastChannel(CHANNEL);
    bc.onmessage = () => cb();
  } catch {
    bc = null;
  }
  return () => {
    window.removeEventListener(MUSIC_CHANGED_EVENT, cb);
    bc?.close();
  };
}

export async function listTracks(): Promise<StoredTrack[]> {
  try {
    const all = (await withStore<StoredTrack[]>('readonly', (s) => s.getAll())) ?? [];
    return all.sort((a, b) => a.order - b.order);
  } catch {
    return [];
  }
}

export async function addTracks(files: File[]): Promise<{ added: number; skipped: string[] }> {
  const existing = await listTracks();
  let order = existing.reduce((m, t) => Math.max(m, t.order), -1) + 1;
  const skipped: string[] = [];
  let added = 0;
  for (const file of files) {
    const isAudio = file.type.startsWith('audio/') || /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba|webm)$/i.test(file.name);
    if (!isAudio || file.size === 0 || file.size > MAX_TRACK_BYTES) {
      skipped.push(file.name);
      continue;
    }
    const track: StoredTrack = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name.replace(/\.[^.]+$/, ''),
      order: order++,
      size: file.size,
      type: file.type || 'audio/mpeg',
      blob: file,
    };
    await withStore('readwrite', (s) => s.put(track));
    added++;
  }
  if (added > 0) notifyChanged();
  return { added, skipped };
}

export async function removeTrack(id: string): Promise<void> {
  await withStore('readwrite', (s) => s.delete(id));
  notifyChanged();
}

export async function moveTrack(id: string, delta: -1 | 1): Promise<void> {
  const list = await listTracks();
  const i = list.findIndex((t) => t.id === id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    list.forEach((t, k) => store.put({ ...t, order: k }));
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
  notifyChanged();
}
