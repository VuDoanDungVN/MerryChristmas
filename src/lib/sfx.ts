// Tiny WebAudio sound effects (no audio files): a bell "ting" and little jingles.
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function bell(c: AudioContext, freq: number, at: number, vol = 0.18, dur = 1.3) {
  for (const [mul, g] of [
    [1, 1],
    [2.76, 0.35],
    [5.4, 0.12],
  ] as const) {
    const o = c.createOscillator();
    const gain = c.createGain();
    o.type = 'sine';
    o.frequency.value = freq * mul;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(vol * g, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur / mul ** 0.35);
    o.connect(gain).connect(c.destination);
    o.start(at);
    o.stop(at + dur + 0.1);
  }
}

/** Short bell when an icon is tapped. */
export function ting() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  const notes = [1318.5, 1568, 1760, 2093];
  bell(c, notes[Math.floor(Math.random() * notes.length)], t, 0.14, 0.9);
}

/** Cheerful rising chime for a freshly sent wish. */
export function chime() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  [784, 988, 1175, 1568].forEach((f, i) => bell(c, f, t + i * 0.12, 0.16, 1.4));
}

/** Longer jingle for the stroke of Christmas. */
export function jingle() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  // "Jingle Bells" chorus opening: E E E(2) E E E(2) E G C D E
  const E = 659.3, G = 784, C = 523.3, D = 587.3, F = 698.5;
  const seq: Array<[number, number]> = [
    [E, 0], [E, 0.3], [E, 0.6], [E, 1.2], [E, 1.5], [E, 1.8], [E, 2.4], [G, 2.7], [C, 3.0], [D, 3.3], [E, 3.6],
    [F, 4.8], [F, 5.1], [F, 5.4], [F, 5.7], [F, 6.0], [E, 6.3], [E, 6.6], [E, 6.9], [E, 7.2], [D, 7.5], [D, 7.8], [E, 8.1], [D, 8.4], [G, 9.0],
  ];
  seq.forEach(([f, o]) => bell(c, f * 2, t + o, 0.15, 0.9));
}
