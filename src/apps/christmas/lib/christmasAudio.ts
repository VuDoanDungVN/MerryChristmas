import type { MusicTrackId } from '../types/christmas';

export interface TrackMeta {
  id: MusicTrackId;
  title: string;
  tempoBpm: number;
  notes: Array<{ midi: number; beats: number; harmony?: number }>;
}

// Gentle festive chime patterns (original music-box voicings inspired by winter celebrations)
export const CHRISTMAS_TRACKS: Record<MusicTrackId, TrackMeta> = {
  'jingle-bells': {
    id: 'jingle-bells',
    title: '冬の夜の鈴',
    tempoBpm: 118,
    notes: [
      { midi: 64, beats: 1, harmony: 48 },
      { midi: 64, beats: 1 },
      { midi: 64, beats: 2, harmony: 55 },
      { midi: 64, beats: 1, harmony: 48 },
      { midi: 64, beats: 1 },
      { midi: 64, beats: 2, harmony: 55 },
      { midi: 64, beats: 1, harmony: 48 },
      { midi: 67, beats: 1 },
      { midi: 60, beats: 1.5, harmony: 52 },
      { midi: 62, beats: 0.5 },
      { midi: 64, beats: 4, harmony: 48 },
      { midi: 65, beats: 1, harmony: 53 },
      { midi: 65, beats: 1 },
      { midi: 65, beats: 1.5 },
      { midi: 65, beats: 0.5 },
      { midi: 65, beats: 1, harmony: 48 },
      { midi: 64, beats: 1 },
      { midi: 64, beats: 1 },
      { midi: 64, beats: 1 },
      { midi: 67, beats: 1, harmony: 55 },
      { midi: 67, beats: 1 },
      { midi: 65, beats: 1 },
      { midi: 62, beats: 1, harmony: 55 },
      { midi: 60, beats: 4, harmony: 48 },
    ],
  },
  'silent-night': {
    id: 'silent-night',
    title: 'きよしこの夜',
    tempoBpm: 84,
    notes: [
      { midi: 67, beats: 1.5, harmony: 48 },
      { midi: 69, beats: 0.5 },
      { midi: 67, beats: 1, harmony: 52 },
      { midi: 64, beats: 3, harmony: 48 },
      { midi: 67, beats: 1.5, harmony: 48 },
      { midi: 69, beats: 0.5 },
      { midi: 67, beats: 1, harmony: 52 },
      { midi: 64, beats: 3, harmony: 48 },
      { midi: 74, beats: 2, harmony: 55 },
      { midi: 74, beats: 1 },
      { midi: 71, beats: 3, harmony: 55 },
      { midi: 72, beats: 2, harmony: 48 },
      { midi: 72, beats: 1 },
      { midi: 67, beats: 3, harmony: 52 },
    ],
  },
  'we-wish-you': {
    id: 'we-wish-you',
    title: 'メリークリスマス',
    tempoBpm: 112,
    notes: [
      { midi: 62, beats: 1, harmony: 55 },
      { midi: 67, beats: 1, harmony: 55 },
      { midi: 67, beats: 0.5 },
      { midi: 69, beats: 0.5 },
      { midi: 67, beats: 0.5 },
      { midi: 66, beats: 0.5 },
      { midi: 64, beats: 1, harmony: 52 },
      { midi: 64, beats: 1 },
      { midi: 64, beats: 1 },
      { midi: 69, beats: 1, harmony: 57 },
      { midi: 69, beats: 0.5 },
      { midi: 71, beats: 0.5 },
      { midi: 69, beats: 0.5 },
      { midi: 67, beats: 0.5 },
      { midi: 66, beats: 1, harmony: 50 },
      { midi: 62, beats: 1 },
      { midi: 62, beats: 1 },
      { midi: 71, beats: 1, harmony: 59 },
      { midi: 71, beats: 0.5 },
      { midi: 72, beats: 0.5 },
      { midi: 71, beats: 0.5 },
      { midi: 69, beats: 0.5 },
      { midi: 67, beats: 1, harmony: 55 },
      { midi: 64, beats: 1 },
      { midi: 62, beats: 0.5 },
      { midi: 62, beats: 0.5 },
      { midi: 64, beats: 1, harmony: 48 },
      { midi: 69, beats: 1, harmony: 50 },
      { midi: 66, beats: 1 },
      { midi: 67, beats: 3, harmony: 55 },
    ],
  },
  'deck-the-halls': {
    id: 'deck-the-halls',
    title: 'キャンドルのダンス',
    tempoBpm: 110,
    notes: [
      { midi: 72, beats: 1.5, harmony: 53 },
      { midi: 70, beats: 0.5 },
      { midi: 69, beats: 1, harmony: 57 },
      { midi: 67, beats: 1 },
      { midi: 65, beats: 1, harmony: 53 },
      { midi: 67, beats: 1 },
      { midi: 69, beats: 1 },
      { midi: 65, beats: 1, harmony: 48 },
      { midi: 67, beats: 0.5, harmony: 55 },
      { midi: 69, beats: 0.5 },
      { midi: 70, beats: 0.5 },
      { midi: 67, beats: 0.5 },
      { midi: 69, beats: 1.5, harmony: 53 },
      { midi: 67, beats: 0.5 },
      { midi: 65, beats: 1 },
      { midi: 64, beats: 1, harmony: 48 },
      { midi: 65, beats: 2, harmony: 53 },
    ],
  },
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class FestiveAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private stepIndex = 0;
  private currentTrackId: MusicTrackId = 'jingle-bells';
  private playing = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.22;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playBellNote(freq: number, durationSec: number, gainAmount: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.exponentialRampToValueAtTime(gainAmount, now + 0.025);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.25, durationSec * 1.15));

    osc1.connect(noteGain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(noteGain);
    noteGain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    const stopTime = now + Math.max(0.3, durationSec * 1.25);
    osc1.stop(stopTime);
    osc2.stop(stopTime);
  }

  private scheduleNext = () => {
    if (!this.playing) return;
    const track = CHRISTMAS_TRACKS[this.currentTrackId] || CHRISTMAS_TRACKS['jingle-bells'];
    const note = track.notes[this.stepIndex % track.notes.length];
    const beatSec = 60 / track.tempoBpm;
    const durationSec = note.beats * beatSec;

    this.playBellNote(midiToFreq(note.midi), durationSec, 0.36);
    if (note.harmony) {
      this.playBellNote(midiToFreq(note.harmony), durationSec * 1.3, 0.14);
    }

    this.stepIndex = (this.stepIndex + 1) % track.notes.length;
    this.timerId = window.setTimeout(this.scheduleNext, durationSec * 1000);
  };

  public start(trackId: MusicTrackId) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.currentTrackId !== trackId) {
      this.currentTrackId = trackId;
      this.stepIndex = 0;
    }
    if (this.playing) {
      this.stop();
    }
    this.playing = true;
    this.scheduleNext();
  }

  public setTrack(trackId: MusicTrackId) {
    if (this.currentTrackId === trackId) return;
    this.currentTrackId = trackId;
    this.stepIndex = 0;
    if (this.playing) {
      if (this.timerId !== null) {
        window.clearTimeout(this.timerId);
        this.timerId = null;
      }
      this.scheduleNext();
    }
  }

  public stop() {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public isPlaying() {
    return this.playing;
  }
}

export const festiveAudio = new FestiveAudioEngine();
