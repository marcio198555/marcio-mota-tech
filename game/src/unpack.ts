// 5.0: a piece of music leaves its small file. Unpacked, a minute of it takes some twenty megabytes, so a phone gets it as fine as its
// memory allows: a strong one as it was recorded, a middle one with fewer samples a second (up to 16 kHz: nobody hears that on a phone),
// a weak one with half of them (24000) and with one ear instead of two: a quarter of the memory.

import { roomy } from './kept';

/** One channel out of two. */
function one(ctx: BaseAudioContext, b: AudioBuffer): AudioBuffer {
  if (b.numberOfChannels < 2) return b;
  const l = b.getChannelData(0);
  const r = b.getChannelData(1);
  const m = ctx.createBuffer(1, b.length, b.sampleRate);
  const d = m.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (l[i] + r[i]) / 2;
  return m;
}

/** Samples a second for this phone; 0: as recorded. */
export const rateFor = (room: number): number => (room >= 3 ? 0 : room === 2 ? 32000 : 24000);

export function unpack(ctx: BaseAudioContext, raw: ArrayBuffer): Promise<AudioBuffer> {
  const room = roomy();
  const rate = rateFor(room);
  if (rate && rate < ctx.sampleRate && typeof OfflineAudioContext === 'function') {
    try {
      const small = new OfflineAudioContext(2, 1, rate);
      return small.decodeAudioData(raw.slice(0)).then((b) => (room <= 1 ? one(small, b) : b)).catch(() => ctx.decodeAudioData(raw));
    } catch {
      /* an old web view: as usual */
    }
  }
  return ctx.decodeAudioData(raw);
}
