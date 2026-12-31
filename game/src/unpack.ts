// 5.0: a piece of music leaves its small file. Unpacked, a minute of it takes some twenty megabytes; on a weak phone it is
// unpacked with half as many samples a second (nobody hears that on its loudspeaker): half the memory.

import { lite } from './lite';

export function unpack(ctx: AudioContext, raw: ArrayBuffer): Promise<AudioBuffer> {
  if (lite() && typeof OfflineAudioContext === 'function') {
    try {
      const small = new OfflineAudioContext(2, 1, 24000);
      return small.decodeAudioData(raw.slice(0)).catch(() => ctx.decodeAudioData(raw));
    } catch {
      /* an old web view: as usual */
    }
  }
  return ctx.decodeAudioData(raw);
}
