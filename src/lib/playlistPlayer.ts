import { listTracks, onMusicChanged, type StoredTrack } from './musicLibrary';

/**
 * Plays the imported songs one after another, in order, and starts over after the last one.
 * One shared <audio> element; each song is played from an object URL of its stored file.
 */
class PlaylistPlayer {
  private audio: HTMLAudioElement | null = null;
  private tracks: StoredTrack[] = [];
  private index = 0;
  private url: string | null = null;
  private wanted = false;
  private failures = 0;
  private listeners = new Set<() => void>();
  private loaded = false;

  constructor() {
    if (typeof window !== 'undefined') onMusicChanged(() => void this.reload());
  }

  subscribe(cb: () => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emit() {
    this.listeners.forEach((cb) => cb());
  }

  private ensureAudio() {
    if (this.audio) return this.audio;
    const a = new Audio();
    a.preload = 'auto';
    a.addEventListener('ended', () => {
      this.failures = 0;
      this.advance();
    });
    a.addEventListener('error', () => {
      // A broken file is skipped; if every file is broken, stop instead of spinning.
      this.failures++;
      if (this.failures >= Math.max(1, this.tracks.length)) {
        this.wanted = false;
        this.emit();
        return;
      }
      this.advance();
    });
    a.addEventListener('playing', () => this.emit());
    a.addEventListener('pause', () => this.emit());
    this.audio = a;
    return a;
  }

  private setSource(track: StoredTrack) {
    const a = this.ensureAudio();
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = URL.createObjectURL(track.blob);
    a.src = this.url;
    // A single song simply repeats; several songs go round in order.
    a.loop = this.tracks.length === 1;
  }

  private advance() {
    if (!this.wanted || this.tracks.length === 0) return;
    this.index = (this.index + 1) % this.tracks.length;
    this.setSource(this.tracks[this.index]);
    void this.audio?.play().catch(() => undefined);
    this.emit();
  }

  async reload() {
    const currentId = this.tracks[this.index]?.id;
    this.tracks = await listTracks();
    this.loaded = true;
    if (this.tracks.length === 0) {
      this.audio?.pause();
      this.wanted = false;
      this.emit();
      return;
    }
    const keep = this.tracks.findIndex((t) => t.id === currentId);
    if (keep >= 0) {
      // Same song still there: keep playing, just follow its new position.
      this.index = keep;
      if (this.audio) this.audio.loop = this.tracks.length === 1;
    } else {
      this.index = 0;
      if (this.wanted) {
        this.setSource(this.tracks[0]);
        void this.audio?.play().catch(() => undefined);
      }
    }
    this.emit();
  }

  hasTracks() {
    return this.tracks.length > 0;
  }

  trackCount() {
    return this.tracks.length;
  }

  currentName() {
    return this.tracks[this.index]?.name ?? '';
  }

  isPlaying() {
    return Boolean(this.audio && !this.audio.paused && !this.audio.ended);
  }

  /** Resolves true if sound is playing, false if the browser blocked it (no user gesture yet). */
  async start(): Promise<boolean> {
    if (!this.loaded) await this.reload();
    if (this.tracks.length === 0) return false;
    this.wanted = true;
    this.failures = 0;
    const a = this.ensureAudio();
    if (!a.src) this.setSource(this.tracks[this.index] ?? this.tracks[0]);
    try {
      await a.play();
      this.emit();
      return true;
    } catch {
      return false;
    }
  }

  stop() {
    this.wanted = false;
    this.audio?.pause();
    this.emit();
  }
}

export const playlist = new PlaylistPlayer();
