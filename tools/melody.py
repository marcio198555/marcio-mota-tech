"""3.0: what a player hears on a picture board, as a sound file, made by the game itself.

The built game runs on a clock that only moves when this script says so, and its audio contexts are replaced by offline
ones that move in step with it: every note is played by the game's own code at the moment of the touch, nothing is
imitated. The script taps the arrows like a person (about 1.1 s each, a longer breath at some ends of lines, where the
music box repeats the line), then lets the finale and the closing phrase play.

Usage: python3 tools/melody.py <picture key> <out name> [folder] [--first 0.4] [--every 0.62]
(build first: cd game && npm run build). With --every the touches come evenly, without any longer breath.
Writes <out>.wav (48 kHz, stereo, brought to -16 LUFS) and <out>.json: the time of every arrow (with its id, in the order they leave), of every
note (time, midi note, voice, instrument) and of the closing phrase, in seconds from the start of the file; and how far
the mouth of the singing toy is open, 60 times a second.
"""
import argparse, base64, functools, http.server, json, os, random, re, subprocess, sys, threading, wave
import numpy as np
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = argparse.ArgumentParser()
ARGS.add_argument('key')
ARGS.add_argument('out')
ARGS.add_argument('dir', nargs='?', default='/home/claude/design/music')
ARGS.add_argument('--first', type=float, default=.5)  # seconds of the file before the first touch
ARGS.add_argument('--every', type=float, default=0)
ARGS = ARGS.parse_args()
KEY, OUT, DIR, LEAD, EVERY = ARGS.key, ARGS.out, ARGS.dir, ARGS.first, ARGS.every
RATE = 48000
LUFS = -16.0  # loudness of the file
# Breaths at the ends of lines, by picture: number of the line (from 1): how much of its echo is heard (1: all of it).
BREATH = {'heart': {1: 1}, 'fox': {1: 1, 4: .5}, 'santa': {2: 1, 5: .5}, 'bell': {2: 1, 5: .5}}

CLOCK = """(() => {
  const RATE = %d, SECS = 150;
  let now = 0;
  const D = Date, base = new D(2026, 10, 24, 18, 30, 0).getTime();
  class FDate extends D { constructor(...a) { if (a.length) super(...a); else super(base + now); } static now() { return base + now; } }
  window.Date = FDate;
  performance.now = () => now;
  let raf = [], timers = [], id = 1;
  window.requestAnimationFrame = (f) => { raf.push([id, f]); return id++; };
  window.cancelAnimationFrame = (n) => { raf = raf.filter((x) => x[0] !== n); };
  window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id, t: now + (ms || 0), f, a }); return id++; };
  window.setInterval = (f, ms = 0, ...a) => { timers.push({ id, t: now + ms, f, a, every: Math.max(1, ms) }); return id++; };
  window.clearTimeout = window.clearInterval = (n) => { timers = timers.filter((x) => x.id !== n); };
  const O = window.OfflineAudioContext, P = O.prototype, all = [];
  window.AudioContext = class extends O {
    constructor() { super(2, RATE * SECS, RATE); this.born = now / 1000; all.push(this); }
    get state() { return 'running'; }
    resume() { return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
  };
  const q = 128 / RATE;
  const to = async (c, t) => {
    const goal = Math.round(t / q) * q;
    if (goal < c.currentTime + q * 0.6) return;
    const there = P.suspend.call(c, goal);
    if (c.run) P.resume.call(c); else c.run = P.startRendering.call(c);
    await there;
  };
  // Moves everything on by `ms`: first the sound, then the timers that are due, then one frame.
  window.__go = async (ms) => {
    const end = now + ms;
    for (;;) {
      timers.sort((a, b) => a.t - b.t || a.id - b.id);
      const x = timers[0];
      if (!x || x.t > end) break;
      now = Math.max(now, x.t);
      for (const c of all) await to(c, now / 1000 - c.born);
      if (x.every) x.t += x.every; else timers.shift();
      if (typeof x.f === 'function') x.f(...x.a);
    }
    now = end;
    for (const c of all) await to(c, now / 1000 - c.born);
    const r = raf; raf = [];
    for (const [, f] of r) f(now);
  };
  // The sound of all contexts from `a` to `b` (seconds of the clock), left and right, as 32 bit floats.
  window.__sound = async (a, b) => {
    const n = Math.round((b - a) * RATE), out = [new Float32Array(n), new Float32Array(n)];
    for (const c of all) {
      if (!c.run) continue;
      P.resume.call(c);
      const buf = await c.run;
      for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch), o = Math.round((a - c.born) * RATE); for (let i = 0; i < n; i++) out[ch][i] += d[i + o] || 0; }
    }
    window.__out = out;
  };
  window.__part = (ch, i, n) => { const d = new Uint8Array(window.__out[ch].buffer, i * 4, Math.min(n, window.__out[ch].length - i) * 4); let s = ''; for (let k = 0; k < d.length; k += 32768) s += String.fromCharCode(...d.subarray(k, k + 32768)); return btoa(s); };
  let seed = 7; Math.random = () => { seed = (seed * 16807) %% 2147483647; return (seed - 1) / 2147483646; };
})();""" % RATE

# The free arrow closest to the last one: people clear a board region by region.
NEXT = """(() => { const p = __g.play, b = p.board, w = p.level.w, mid = (a) => { const c = a.cells[a.cells.length >> 1]; return [c % w, Math.floor(c / w)]; };
  const from = window.__last || [0, 0]; let best = null, least = 1e9;
  for (const id of b.freeArrows()) { const a = b.get(id), m = mid(a), d = Math.hypot(m[0] - from[0], m[1] - from[1]) - a.cells.length * 0.12; if (d < least) { least = d; best = a; } }
  window.__last = mid(best); return best.id; })()"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def loudness(d):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'],
                       input=d.astype('<f4').tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])


def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.join(ROOT, 'game', 'dist')))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    rnd = random.Random(KEY)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        page = b.new_context(viewport={'width': 360, 'height': 640}, has_touch=True, is_mobile=True, locale='en-US').new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script(CLOCK)
        page.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?debug&ads=off')
        ev = page.evaluate
        go = lambda ms: ev('(ms) => __go(ms)', ms)
        at = lambda: ev('performance.now()') / 1000
        go(100)
        ev("""() => { __g.winterForce = false; __g.setSave({ level: 150, born: 21, wins: 149, pics: { 60: 3 }, picSeen: 60, settings: { lang: 'en', praise: false },
          seen: { pic: true, picAsk: true, lock: true, bomb: true, fog: true, zoom: true, peek: true, tap: true, blocked: true, review: 2 } }); __g.unlock(); }""")
        # the picture of that name
        n = ev("(k) => { for (let i = 1; i <= 60; i++) { __g.picture(i); if (__g.view.paint.pic.key === k) return i; } return 0; }", KEY)
        assert n, KEY
        for _ in range(60):
            go(100)
            page.wait_for_timeout(40)
            if ev("__g.sfx.box.samples.wish.length > 0 && __g.sfx.box.samples.complete"):
                break
        assert ev("__g.sfx.box.samples.complete"), 'the instruments did not load'
        for _ in range(20):
            go(100)
        ev("() => { __g.sfx.box.heard = []; }")
        s = ev("(() => { const t = __g.play.tune; return { tune: t.tune.id, composer: t.tune.composer, year: t.tune.year, form: t.form, tempo: t.tune.tempo, from: t.from, lines: t.lines, notes: t.notes.map((x) => x.midi) }; })()")
        total = len(s['from']) - 1
        ends = [s['from'].index(x) for x in s['lines'][1:]]  # number of arrows gone at the end of each line
        start = at() - LEAD
        arrows, echoes = [], []
        for k in range(total):
            aid = ev(NEXT)
            pos = ev("(id) => { const p = __g.play, a = p.board.get(id), w = p.level.w; return { dir: a.dir, cells: a.cells.map((c) => [c % w, Math.floor(c / w)]) }; }", aid)
            t = at()
            plan = ev("(id) => { const r = []; const f = __g.sfx.box.tap.bind(__g.sfx.box); __g.sfx.box.tap = (k) => { const p = f(k); r.push(p); return p; }; __g.tap(id); delete __g.sfx.box.tap; return r[0]; }", aid)
            arrows.append({'t': round(t - start, 4), 'k': k, 'id': aid, **pos, 'notes': [s['notes'][i] for i in range(s['from'][k], s['from'][k + 1])]})
            if k == total - 1:
                break
            line = ends.index(k + 1) + 1 if (k + 1) in ends else 0
            gap = EVERY or max(.62, rnd.gauss(1.08, .16))
            part = 0 if EVERY else BREATH.get(KEY, {}).get(line, 0)
            if part and plan['echo']:
                w = plan['echo']['wait']
                gap = (w[-1] + .75 if part == 1 else w[0] + (w[-1] - w[0]) * part - .08)
                if w[0] < gap:
                    echoes.append({'line': line, 'start': round(t - start + plan['echo']['wait'][0], 3), 'end': round(t - start + min(gap, plan['echo']['wait'][-1] + .5), 3), 'cut': plan['echo']['wait'][-1] > gap})
            left = gap * 1000
            while left > 0:
                go(min(left, 1000 / 60))
                left -= 1000 / 60
        # the finale
        ev("() => { const x = __g.sfx.box, f = x.close.bind(x); x.close = (...a) => { const r = f(...a); window.__close = [performance.now() / 1000, r]; return r; }; }")
        while not ev("!!window.__close"):
            go(1000 / 60)
        t, c = ev("window.__close")
        closing = {'start': round(t - start + c['start'], 3), 'final': round(t - start + c['final'], 3), 'end': round(t - start + c['end'], 3)}
        stop = t + c['end'] + .5
        dialog, open_ = None, []
        while at() < stop + .1:
            if at() < t + c['end']:
                open_.append(round(ev("__g.sfx.box.mouth()"), 3))
            go(1000 / 60)
            if dialog is None and ev("!document.getElementById('modal').classList.contains('hidden')"):
                dialog = round(at() - start, 3)
        heard = ev("(() => { const c = __g.sfx.box.ctx; return __g.sfx.box.heard.map((x) => ({ t: x.t + c.born, midi: x.midi, voice: x.part, by: x.by, vel: Math.round(x.vel * 100) / 100 })); })()")
        ev("([a, b]) => __sound(a, b)", [start, stop])
        size = int(round((stop - start) * RATE))
        d = np.stack([np.concatenate([np.frombuffer(base64.b64decode(ev("([c, i, n]) => __part(c, i, n)", [ch, i, 480000])), '<f4') for i in range(0, size, 480000)]) for ch in (0, 1)], 1)
        b.close()
    assert not errors, errors
    n0 = int(.45 * RATE)
    d[-n0:] *= (.5 + .5 * np.cos(np.pi * np.arange(n0) / n0))[:, None]
    played, top = loudness(d), float(np.abs(d).max())
    gain = 10 ** ((LUFS - played) / 20)
    d = d * gain
    peak = float(np.abs(d).max())
    if peak > .89:  # rounder at the very top only
        a, k = np.abs(d), .7
        d = np.where(a > k, np.sign(d) * (k + (.89 - k) * np.tanh((a - k) / (.89 - k))), d)
        peak = float(np.abs(d).max())
    os.makedirs(DIR, exist_ok=True)
    np.save(f'/tmp/{OUT}.npy', d.astype(np.float32))
    w = wave.open(f'{DIR}/{OUT}.wav', 'wb')
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(RATE)
    w.writeframes((np.clip(d, -1, 1) * 32767).round().astype('<i2').tobytes())
    w.close()
    for x in heard:
        x['t'] = round(x['t'] - start, 4)
    info = {'picture': KEY, 'number': n, 'title': s['tune'], 'composer': s['composer'], 'year': s['year'], 'tempo': s['tempo'], 'rate': RATE, 'loudness_in_game': played, 'gain_of_file': round(gain, 3), 'length': round(len(d) / RATE, 3), 'first_touch': LEAD,
            'seconds_per_arrow': round((arrows[-1]['t'] - arrows[0]['t']) / (total - 1), 3), 'arrows': arrows, 'lines': [{'line': i + 1, 'last_arrow': e} for i, e in enumerate(ends)], 'echoes': echoes,
            'closing': closing, 'dialog': dialog, 'mouth': {'start': round(t - start, 4), 'fps': 60, 'open': open_}, 'notes': sorted(heard, key=lambda x: x['t'])}
    json.dump(info, open(f'{DIR}/{OUT}.json', 'w'), indent=1)
    print(OUT, 'picture', n, KEY, s['tune'], s['form'], '%d arrows, %d notes, %.1f s, in the game %.1f LUFS, peak %.2f; file %.0f LUFS, peak %.2f; %.2f s per arrow' % (total, len(s['notes']), len(d) / RATE, played, top, LUFS, peak, info['seconds_per_arrow']), 'closing', closing, 'dialog', dialog, 'echoes', len(echoes))


if __name__ == '__main__':
    main()
