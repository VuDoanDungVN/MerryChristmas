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

/** Taiko drum + a rising koto-like pentatonic run for the stroke of midnight. */
export function shogatsu() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  // taiko: three booming hits
  [0, 0.55, 1.1].forEach((o, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t + o);
    osc.frequency.exponentialRampToValueAtTime(48, t + o + 0.35);
    gain.gain.setValueAtTime(0.0001, t + o);
    gain.gain.exponentialRampToValueAtTime(i === 2 ? 0.6 : 0.42, t + o + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + o + 0.7);
    osc.connect(gain).connect(c.destination);
    osc.start(t + o);
    osc.stop(t + o + 0.8);
  });
  // miyako-bushi / yo scale run: D E G A B (pentatonic), plucked bells
  const penta = [587.3, 659.3, 784, 880, 987.8, 1174.7, 1318.5, 1568, 1760];
  penta.forEach((f, i) => bell(c, f, t + 1.5 + i * 0.16, 0.14, 1.6));
  [784, 987.8, 1174.7, 1568].forEach((f) => bell(c, f, t + 3.1, 0.16, 2.4));
}
