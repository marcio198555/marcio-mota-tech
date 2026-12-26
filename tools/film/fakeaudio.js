// The game's own sound for a film made picture by picture: everything the game plays is written, at the time of the
// film's clock (clock30.js, before this file), into one OfflineAudioContext; __sound() renders it at the end.
(() => {
  const RATE = 48000; const LEN = window.__soundLength || 120; let ctx = null;
  const now = () => (window.__now ? window.__now() : 0) / 1000;
  const val = Object.getOwnPropertyDescriptor(AudioParam.prototype, 'value');
  Object.defineProperty(AudioParam.prototype, 'value', {
    configurable: true, get() { return val.get.call(this); },
    set(x) { const t = now(); if (t <= 0) { val.set.call(this, x); return; } try { this.setValueAtTime(x, t); } catch { val.set.call(this, x); } },
  });
  const ss = AudioScheduledSourceNode.prototype, bs = AudioBufferSourceNode.prototype; const start = ss.start, stop = ss.stop, bstart = bs.start;
  ss.start = function (t) { return start.call(this, Math.max(t || 0, now())); };
  ss.stop = function (t) { return stop.call(this, Math.max(t || 0, now())); };
  bs.start = function (t, ...a) { return bstart.call(this, Math.max(t || 0, now()), ...a); };
  // What the game lets go of was heard before: nothing is taken out of the drawing before it is rendered.
  AudioNode.prototype.disconnect = function () {};
  const cancel = AudioParam.prototype.cancelScheduledValues;
  AudioParam.prototype.cancelScheduledValues = function (t) { return cancel.call(this, Math.max(t || 0, now())); };
  window.AudioContext = window.webkitAudioContext = function () {
    if (ctx) return ctx;
    ctx = new OfflineAudioContext(2, RATE * LEN, RATE);
    for (const [k, get] of Object.entries({ currentTime: now, state: () => 'running', baseLatency: () => 0, outputLatency: () => 0 })) Object.defineProperty(ctx, k, { configurable: true, get });
    ctx.resume = ctx.suspend = ctx.close = () => Promise.resolve();
    return ctx;
  };
  /** Everything that was played, as 16-bit samples (left, right, …) in base64; null: the game made no sound. */
  window.__sound = async () => {
    if (!ctx) return null;
    const b = await ctx.startRendering(); const l = b.getChannelData(0), r = b.getChannelData(1); const o = new Int16Array(l.length * 2);
    for (let i = 0; i < l.length; i++) { o[2 * i] = Math.max(-1, Math.min(1, l[i])) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; }
    const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
    return btoa(s);
  };
})();
