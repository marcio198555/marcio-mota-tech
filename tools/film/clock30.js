// Deterministic clock for filming: nothing moves unless __step(ms) is called. Films (video elements) follow it too.
(() => {
  let now = 0;
  const RealDate = Date;
  const base = window.__base || new RealDate(2027, 4, 15, 11, 0, 0).getTime();
  class FDate extends RealDate { constructor(...a) { if (a.length === 0) super(base + now); else super(...a); } static now() { return base + now; } }
  window.Date = FDate;
  performance.now = () => now;
  let raf = []; let rid = 1;
  window.requestAnimationFrame = (f) => { raf.push([rid, f]); return rid++; };
  window.cancelAnimationFrame = (id) => { raf = raf.filter((x) => x[0] !== id); };
  let timers = []; let tid = 1;
  const real = window.setTimeout.bind(window);
  window.__real = real;
  window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id: tid, t: now + (ms || 0), f, a }); return tid++; };
  window.setInterval = (f, ms = 0, ...a) => { timers.push({ id: tid, t: now + ms, f, a, every: Math.max(ms, 1) }); return tid++; };
  window.clearTimeout = window.clearInterval = (id) => { timers = timers.filter((x) => x.id !== id); };
  const born = new WeakMap();
  // ---- films
  const films = new Set(); const P = HTMLMediaElement.prototype; const ct = Object.getOwnPropertyDescriptor(P, 'currentTime');
  P.play = function () {
    if (this.tagName !== 'VIDEO') return Promise.resolve();
    const v = this; v.__t0 = now; films.add(v);
    Object.defineProperty(v, 'currentTime', { configurable: true, get: () => Math.min((now - v.__t0) / 1000, v.duration || 99), set: (x) => { v.__t0 = now - x * 1000; } });
    Object.defineProperty(v, 'ended', { configurable: true, get: () => (now - v.__t0) / 1000 >= (v.duration || 99) });
    timers.push({ id: tid++, t: now, f: () => v.dispatchEvent(new Event('playing')), a: [] });
    return Promise.resolve();
  };
  P.pause = function () { films.delete(this); };
  window.__films = () => Promise.all([...films].filter((v) => v.isConnected && v.readyState >= 1).map((v) => new Promise((ok) => {
    const want = Math.min(v.currentTime, (v.duration || 1) - 0.02); if (Math.abs(ct.get.call(v) - want) < 0.004) return ok();
    v.addEventListener('seeked', () => ok(), { once: true }); real(ok, 1500); ct.set.call(v, want);
  })));
  window.__now = () => now;
  window.__step = (dt) => {
    const target = now + dt;
    for (;;) {
      timers.sort((a, b) => a.t - b.t || a.id - b.id);
      const x = timers[0];
      if (!x || x.t > target) break;
      now = Math.max(now, x.t);
      if (x.every) x.t += x.every; else timers.shift();
      if (typeof x.f === 'function') x.f(...x.a);
    }
    now = target;
    const q = raf; raf = [];
    for (const [, f] of q) f(now);
    for (const an of document.getAnimations()) {
      if (!born.has(an)) { born.set(an, now - dt); an.pause(); }
      const t = now - born.get(an);
      const end = an.effect ? an.effect.getComputedTiming().endTime : 0;
      if (t >= end && Number.isFinite(end)) an.finish(); else an.currentTime = t;
    }
  };
  let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
})();
