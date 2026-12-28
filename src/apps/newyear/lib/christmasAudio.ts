import type { MusicTrackId } from '../types/christmas';

export interface TrackMeta {
  id: MusicTrackId;
  title: string;
  tempoBpm: number;
  notes: Array<{ midi: number; beats: number; harmony?: number }>;
}

// Gentle new-year koto / music-box patterns (original arrangements on the Japanese pentatonic scales)
export const CHRISTMAS_TRACKS: Record<MusicTrackId, TrackMeta> = {
  sakura: {
    id: 'sakura',
    title: 'さくら (風)',
    tempoBpm: 76,
    notes: [
      { midi: 69, beats: 1, harmony: 45 },
      { midi: 69, beats: 1 },
      { midi: 71, beats: 2, harmony: 52 },
      { midi: 69, beats: 1, harmony: 45 },
      { midi: 69, beats: 1 },
      { midi: 71, beats: 2, harmony: 52 },
      { midi: 69, beats: 1, harmony: 45 },
      { midi: 71, beats: 1 },
      { midi: 72, beats: 1, harmony: 52 },
      { midi: 71, beats: 1 },
      { midi: 69, beats: 1, harmony: 45 },
      { midi: 71, beats: 1 },
      { midi: 69, beats: 1, harmony: 52 },
      { midi: 65, beats: 1 },
      { midi: 64, beats: 3, harmony: 45 },
      { midi: 64, beats: 1, harmony: 52 },
      { midi: 64, beats: 1 },
      { midi: 65, beats: 1 },
      { midi: 64, beats: 1 },
      { midi: 64, beats: 1, harmony: 45 },
      { midi: 65, beats: 1 },
      { midi: 64, beats: 1 },
      { midi: 62, beats: 1, harmony: 52 },
      { midi: 60, beats: 1 },
      { midi: 62, beats: 1, harmony: 45 },
      { midi: 64, beats: 1 },
      { midi: 62, beats: 1 },
      { midi: 60, beats: 1, harmony: 52 },
      { midi: 59, beats: 1 },
      { midi: 57, beats: 3, harmony: 45 },
    ],
  },
  'haru-no-umi': {
    id: 'haru-no-umi',
    title: '春の海 (風)',
    tempoBpm: 96,
    notes: [
      { midi: 62, beats: 0.5, harmony: 50 },
      { midi: 64, beats: 0.5 },
      { midi: 67, beats: 0.5 },
      { midi: 69, beats: 0.5 },
      { midi: 71, beats: 0.5, harmony: 55 },
      { midi: 69, beats: 0.5 },
      { midi: 67, beats: 0.5 },
      { midi: 64, beats: 0.5 },
      { midi: 62, beats: 0.5, harmony: 50 },
      { midi: 64, beats: 0.5 },
      { midi: 67, beats: 0.5 },
      { midi: 69, beats: 0.5 },
      { midi: 74, beats: 1, harmony: 57 },
      { midi: 71, beats: 0.5 },
      { midi: 69, beats: 0.5 },
      { midi: 67, beats: 0.5, harmony: 55 },
      { midi: 64, beats: 0.5 },
      { midi: 62, beats: 0.5 },
      { midi: 64, beats: 0.5 },
      { midi: 67, beats: 1, harmony: 50 },
      { midi: 69, beats: 0.5 },
      { midi: 71, beats: 0.5 },
      { midi: 74, beats: 0.5, harmony: 57 },
      { midi: 76, beats: 0.5 },
      { midi: 74, beats: 0.5 },
      { midi: 71, beats: 0.5 },
      { midi: 69, beats: 0.5, harmony: 55 },
      { midi: 67, beats: 0.5 },
      { midi: 64, beats: 0.5 },
      { midi: 62, beats: 2, harmony: 50 },
    ],
  },
  oshogatsu: {
    id: 'oshogatsu',
    title: 'お正月 (風)',
    tempoBpm: 108,
    notes: [
      { midi: 72, beats: 0.5, harmony: 48 },
      { midi: 74, beats: 0.5 },
      { midi: 76, beats: 1 },
      { midi: 79, beats: 1, harmony: 55 },
      { midi: 76, beats: 1 },
      { midi: 74, beats: 0.5, harmony: 48 },
      { midi: 72, beats: 0.5 },
      { midi: 69, beats: 2, harmony: 53 },
      { midi: 72, beats: 0.5, harmony: 48 },
      { midi: 74, beats: 0.5 },
      { midi: 76, beats: 1 },
      { midi: 79, beats: 1, harmony: 55 },
      { midi: 81, beats: 1 },
      { midi: 79, beats: 0.5, harmony: 48 },
      { midi: 76, beats: 0.5 },
      { midi: 74, beats: 2, harmony: 55 },
      { midi: 72, beats: 1, harmony: 48 },
      { midi: 72, beats: 1 },
      { midi: 76, beats: 1, harmony: 55 },
      { midi: 79, beats: 1 },
      { midi: 81, beats: 1, harmony: 53 },
      { midi: 79, beats: 0.5 },
      { midi: 76, beats: 0.5 },
      { midi: 74, beats: 1, harmony: 55 },
      { midi: 72, beats: 0.5, harmony: 48 },
      { midi: 74, beats: 0.5 },
      { midi: 76, beats: 3, harmony: 48 },
    ],
  },
  asahi: {
    id: 'asahi',
    title: '初日の出',
    tempoBpm: 64,
    notes: [
      { midi: 57, beats: 2, harmony: 45 },
      { midi: 60, beats: 2 },
      { midi: 64, beats: 2, harmony: 52 },
      { midi: 67, beats: 2 },
      { midi: 69, beats: 2, harmony: 45 },
      { midi: 72, beats: 2 },
      { midi: 76, beats: 3, harmony: 52 },
      { midi: 74, beats: 1 },
      { midi: 72, beats: 2, harmony: 45 },
      { midi: 69, beats: 2 },
      { midi: 67, beats: 2, harmony: 52 },
      { midi: 69, beats: 2 },
      { midi: 72, beats: 2, harmony: 45 },
      { midi: 76, beats: 2 },
      { midi: 79, beats: 4, harmony: 52 },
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
  private currentTrackId: MusicTrackId = 'sakura';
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
    const track = CHRISTMAS_TRACKS[this.currentTrackId] || CHRISTMAS_TRACKS['sakura'];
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
