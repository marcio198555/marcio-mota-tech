// Renders the trailer's music without a loudspeaker: window.stems(name) gives one part as 32-bit samples (left, then right).
import { Samples, pick } from '../../game/src/samples';
import type { Instrument } from '../../game/src/bank';
import { sing } from '../../game/src/clayvoice';
import { bassOf, middleOf, under } from '../../game/src/tunes';
import type { Note } from '../../game/src/tunes';
import { ALL, B, PART, TAPS, at, singers } from './score';

const RATE = 48000;
const LONG = PART.end * B + 1.6;

async function part(name: string): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.round(LONG * RATE), RATE);
  const kit = new Samples();
  kit.attach(ctx);
  const all: Instrument[] = ['harp', 'box', 'pizz', 'strings', 'flute', 'piano'];
  if (name !== 'choir') {
    kit.want(all);
    for (let i = 0; i < 600 && !kit.complete; i++) await new Promise((r) => setTimeout(r, 25));
    if (!kit.complete) throw new Error('instruments missing');
  }
  const out = ctx.createGain();
  out.connect(ctx.destination);
  const play = (who: Instrument, midi: number, beat: number, vel: number, len = 1.2, pan = 0, soft = 0.004, off = 0): void => {
    const got = kit.get(who);
    if (!got) return;
    const { row, speed } = pick(who, midi);
    const t = beat * B + off;
    const s = ctx.createBufferSource();
    s.buffer = got.buffer;
    s.playbackRate.value = speed;
    const g = ctx.createGain();
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    const v = vel * row[3];
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + soft);
    const end = t + Math.min(len, (row[2] - 0.1) / speed);
    g.gain.setValueAtTime(v, end);
    g.gain.setTargetAtTime(0, end, who === 'strings' ? 0.16 : 0.09);
    s.connect(g);
    g.connect(p);
    p.connect(out);
    s.start(Math.max(0, t), row[1] + got.shift, row[2] / speed + 0.5);
    s.stop(end + 0.9);
  };
  const chordAt = (b: number): NonNullable<Note['chord']> => ([...ALL].reverse().find((x) => x.at <= b + 1e-6) as Note).chord as NonNullable<Note['chord']>;

  if (name === 'lead') {
    // The question: the arrows alone, one note each.
    for (const n of at(0, 14)) play('harp', n.midi, n.at, 0.95, 2.2, (n.at / 14 - 0.5) * 0.5);
    for (const n of at(8, 14)) play('box', n.midi, n.at, 0.16, 1.2, 0.2);
    play('harp', at(14, 16)[0].midi, 14, 0.5, 2);
    // Arrows between the notes of the tune play a note of its chord.
    const between = (b: number, i: number, v: number): void => {
      const t = middleOf(chordAt(b));
      const up = [0, 1, 2, 1][i % 4];
      play('harp', t[up] + 12, b, v, 0.8, Math.sin(b * 5.1) * 0.45);
    };
    TAPS.heart.filter((b) => b % 1).forEach((b, i) => between(b, i, 0.4));
    // The answer: two arrows to a beat, the tune on the beat, the chord between.
    for (const n of at(16, 28)) {
      play('harp', n.midi, n.at, 0.9, 1.6, Math.sin(n.at * 2.1) * 0.35);
      play('box', n.midi, n.at, 0.22, 1.2, 0.15);
    }
    TAPS.fox.filter((b) => b % 1).forEach((b, i) => between(b, i, b < 20 ? 0.44 : 0.36 + 0.012 * i));
    for (const n of at(28, 32)) play('harp', n.midi, n.at, 0.5, 2);
    // The worlds: flute and harp together, the glockenspiel sparkles above.
    for (const n of at(PART.worlds, PART.choir)) {
      play('flute', n.midi, n.at, 0.62, n.len * B * 0.96, -0.12, 0.02);
      play('harp', n.midi, n.at, 0.62, 1.4, 0.18);
      play('piano', n.midi - 12, n.at, 0.4, n.len * B, 0.1);
      play('box', n.midi, n.at, 0.24, 1, 0.3);
    }
    // The choir has the tune: the band only doubles it softly.
    for (const n of at(PART.choir, PART.end)) {
      play('piano', n.midi - 12, n.at, 0.42, n.len * B, -0.1);
      play('box', n.midi, n.at, 0.28, 1.2, 0.25);
      play('harp', n.midi, n.at, 0.34, 1.4, 0.1);
    }
    // A flute dances above the choir.
    const fly = [81, 83, 84.999, 86, 86, 85, 83, 81, 78, 79, 81, 83, 81, 79, 78, 81];
    fly.forEach((m, i) => i < 14 && play('flute', Math.round(m), PART.choir + i + 0.5, 0.2, 0.42 * B, 0.45, 0.012));
    TAPS.card.forEach((b, i) => play('box', middleOf(chordAt(b))[i % 3] + 24, b, 0.2, 0.8, -0.2 + i * 0.06));
    // The last chord opens like a fan.
    [62, 66, 69, 74, 78, 81, 86, 90].forEach((m, i) => play(i < 6 ? 'harp' : 'box', i < 6 ? m : m - 12 + 12, 70, 0.5 - i * 0.03, 2.4, (i - 3.5) * 0.18, 0.004, i * 0.045));
  }

  if (name === 'band') {
    // Soft strings from the second line of the question on.
    const pad = (from: number, len: number, vel: number, up = 0) => middleOf(chordAt(from)).forEach((m, i) => play('strings', m + up, from, vel, len * B, (i - 1) * 0.5, 0.12));
    for (const [b, len, v] of [[4, 4, 0.1], [8, 4, 0.13], [12, 1.5, 0.15], [13.5, 2.5, 0.17]] as const) pad(b, len, v);
    for (let b = 16; b < 28; b += 4) pad(b, 4, 0.2);
    pad(28, 1.5, 0.22); pad(30, 2, 0.26);
    // Chords change inside the bars of the middle part.
    const turns = [...new Set(at(PART.worlds, PART.coda).filter((n) => n.turn === 2 || n.at % 4 === 0).map((n) => n.at))].sort((x, y) => x - y);
    turns.forEach((b, i) => pad(b, (turns[i + 1] ?? PART.coda) - b, b < PART.choir ? 0.27 : 0.25, b < PART.choir ? 0 : 12));
    for (const [b, len] of [[64, 4], [68, 1.5], [70, 2]] as const) pad(b, len, 0.3, 12);
    // Bass.
    for (const b of [8, 12, 13.5]) play('pizz', bassOf(chordAt(b)), b, 0.6, 1.4);
    for (let b = 16; b < 28; b += 1) play('pizz', bassOf(chordAt(b)) + (b % 4 === 3 ? 7 : 0), b, b % 2 ? 0.5 : 0.8, 0.9);
    for (const b of [28, 29.5, 30]) play('pizz', bassOf(chordAt(b)), b, 0.85, 1.4);
    for (let b = PART.worlds; b < 62; b += 0.5) {
      const r = bassOf(chordAt(b));
      play('pizz', r + (b % 2 === 1.5 ? 7 : b % 1 ? 12 : 0), b, b % 1 ? 0.42 : 0.86, 0.5);
      if (b % 1 === 0) play('piano', r, b, 0.26, 0.5 * B);
    }
    for (const b of [62, 64, 65, 66, 67, 68, 69.5, 70]) { play('pizz', bassOf(chordAt(b)), b, 0.95, 1.6); play('piano', bassOf(chordAt(b)), b, 0.4, 1.5); }
    // Piano chords after the beat, from the answer on.
    for (let b = 16; b < 62; b += 1) if (b < 28 || b >= PART.worlds) middleOf(chordAt(b)).forEach((m, i) => play('piano', m + 12, b + 0.5, b < 28 ? 0.2 : 0.27, 0.3 * B, (i - 1) * 0.35));
    // Second voice of the worlds.
    for (const n of at(PART.worlds, PART.choir)) play('flute', under(n), n.at, 0.3, n.len * B * 0.9, 0.35, 0.02);
  }

  if (name === 'choir') {
    for (const s of singers()) {
      const p = ctx.createStereoPanner();
      p.pan.value = s.pan;
      p.connect(out);
      sing(ctx, p, s.throat, s.sung, 0, s.loud);
    }
  }
  return ctx.startRendering();
}

(window as unknown as { stem: unknown }).stem = async (name: string): Promise<string> => {
  const b = await part(name);
  const l = b.getChannelData(0);
  const r = b.getChannelData(1);
  const x = new Float32Array(l.length * 2);
  x.set(l);
  x.set(r, l.length);
  const u = new Uint8Array(x.buffer);
  let s = '';
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
};
