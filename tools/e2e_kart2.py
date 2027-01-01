"""Grand Prix, what came after e2e_kart.py: the photo finish, the race of the day, the short cuts.
Usage: python3 tools/e2e_kart2.py [photo] [day] [small] [cuts] [cold]      (nothing: all of it); pictures go to $KART_PICS if it is set"""
import os, sys
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, check, done
from e2e_kart import APART, K, SAVE, RACED, SLOW, race_on, to_the_end, garage

PICS = os.environ.get('KART_PICS')
ME = f"{K}.race.karts.find((k) => !k.mind)"


def shot(p, name):
    if PICS:
        p.page.screenshot(path=f'{PICS}/{name}.png', timeout=120000)


def near_the_line(p, behind, rival=1.0):
    """The player and one other a few metres before the last line, `behind` metres apart."""
    p.ev(f"""([behind]) => {{ const r = {K}.race, me = {ME}, o = r.karts.find((k) => k.mind), all = r.o.laps * r.road.L, line = {K}.land.info.start;
      [[me, 10, -1.6], [o, 10 + behind, 1.4]].forEach(([k, back, u]) => {{ Object.assign(k, {{ way: all - back, s: r.road.wrap(line - back), lap: r.o.laps, u, psi: 0, v: 14, spin: 0, laps: [20, 20, 20].slice(0, r.o.laps - 1) }}); }});
      for (const k of r.karts) if (k !== me && k !== o) Object.assign(k, {{ way: 5, s: r.road.wrap(line + 5), lap: 1 }}); }}""", [behind])


def photo(br):
    print('photo finish')
    p = Phone(br, RACED)
    p.ev("__g.openScreen('kart')")
    garage(p)
    p.ev(f"() => {{ void {K}.begin({{ course: 'beach', trial: false }}); }}")
    race_on(p, 'a race')
    p.ev(f"() => {{ window.__shared = []; {K}.d.native.shareImage = (u, text) => __shared.push([u.slice(0, 22), u.length, text]); }}")
    p.ev(f'() => {K}.ff(14, true)')
    near_the_line(p, 0.9)
    for _ in range(30):
        if p.ev("() => !!document.querySelector('.kt-photo')"):
            break
        p.ev(f'() => {K}.ff(0.1, true)')
    check(p.ev("() => !!document.querySelector('.kt-photo')"), 'two within a fifth of a second: a photo')
    p.until("() => !!document.querySelector('.kt-photo img')", 'the picture with the times', SLOW)
    shot(p, 'photo')
    check(p.ev(f'() => {K}.race.karts.every((k) => [k.s, k.u, k.v, k.h].every(Number.isFinite))'), 'the karts are as they were')
    to_the_end(p)
    p.until("() => !!document.querySelector('.kt-keep img')", 'the picture stays with the results', SLOW)
    shot(p, 'photo-results')
    p.tap('[data-do=photo]')
    check(p.ev("() => __shared.length === 1 && __shared[0][0] === 'data:image/png;base64,' && __shared[0][1] > 20000"), '« Partager » hands over a picture')
    p.tap('[data-do=again]')
    race_on(p, 'again')
    p.ev(f'() => {K}.ff(14, true)')
    near_the_line(p, 9)
    p.ev(f'() => {K}.ff(1.6, true)')
    check(p.ev(f"() => !document.querySelector('.kt-photo') && {ME}.done !== null"), 'far apart: no photo')


def day(br):
    print('the race of the day')
    p = Phone(br, {**RACED, 'kart': {'seen': ['first'], 'races': 3}})
    p.ev("__g.openScreen('kart')")
    garage(p)
    check(p.ev("() => !!document.querySelector('.kt-day img')"), 'a tile in the garage')
    p.wait(1500)
    shot(p, 'day-garage')
    p.tap('.kt-day')
    race_on(p, 'it starts')
    check(p.ev(f'() => {K}.race.karts.length') == 1 and p.ev(f'() => {K}.race.o.speed') == 1, 'alone, the same class for everybody')
    n = p.ev(f'() => {K}.plan.day')
    to_the_end(p)
    d = p.ev('() => __g.store.data.kart.day')
    check(d and d['n'] == n and d['best'] > 0, 'the time of the day is kept')
    check(p.ev("() => !!localStorage.getItem('fletch.ghost.day')"), 'with its ghost')
    p.tap('[data-do=again]')
    race_on(p, 'again')
    check(p.ev(f'() => !!{K}.rival && {K}.wants === 0'), 'the own drive goes along')
    # midnight passes during the race: the result stays with the day it was started on
    p.ev(f'() => {{ const t = {K}.d.today(); {K}.d.today = () => t + 1; }}')
    to_the_end(p)
    check(p.ev('() => __g.store.data.kart.day.n') == n, 'midnight in the race: counted for its own day')
    p.tap('[data-do=again]')
    race_on(p, 'again after midnight')
    check(p.ev(f'() => {K}.plan.day') == n + 1 and p.ev(f'() => {K}.rival === null || {K}.wants > 0'), '« again » takes the new day')


# The short cuts, by their place along the road (tools/lands/c_<id>.py)
CUTS = {'castle': (519, 549), 'reef': (420, 452), 'clouds': (399, 430)}
DRIVE = """([a, b, how, deep, secs]) => {
  const K = __g.kart, r = K.race, road = r.road, L = road.L, line = K.land.info.start, k = r.karts.find((k) => !k.mind);
  const mod = (x) => ((x % L) + L) % L;
  let way = mod(a - 22 - line); if (way < 30) way += L;
  Object.assign(k, { way, s: road.wrap(line + way), lap: Math.floor(way / L) + 1, u: 0, psi: 0, skew: 0, slide: 0, h: 0, vh: 0, air: false, spin: 0, v: how === 'slow' ? 5 : r.top, push: 0, laps: [] });
  let turn = 0; for (let s = a; s < b; s += 1) turn += road.bend(s);
  const side = turn > 0 ? 1 : -1, out = { bad: [], deep: 0, off: 0, t: -1, laps: 0, stuck: 0, trace: [] };
  const w = { p: [0, 0, 0] };
  K.keys.clear(); if (how === 'slow') K.keys.add('arrowdown');
  let t0 = null, still = 0, boosted = false;
  for (let i = 0; i < secs * 20; i++) {
    const rel = mod(k.s - a + L / 2) - L / 2, span = b - a, look = 4 + k.v * 0.36;
    const here = road.at(k.s, { p: [0, 0, 0], R: [1, 0, 0], N: [0, 1, 0], T: [0, 0, -1] });
    const inside = rel > -5 && rel < span - 6;
    const u = deep && inside ? side * (here.hw + deep) : r.best(k.s + look);
    let s = Math.atan2(u - k.u, look * 0.8);
    s = Math.max(-1, Math.min(1, (s - k.psi) * 2.4 + (road.bend(k.s + 1.5) * k.v * 0.455) / 1.95));
    if (how === 'turnround') s = inside ? ((i / 16) % 2 < 1 ? 1 : -1) : s;
    if (how === 'wall') s = inside && i % 120 < 70 ? side : s;
    K.stick = { id: -9, x0: 0, x: Math.sign(s) * Math.abs(s) ** 0.8 * 54, y: 0 };
    if (how === 'turnround') { if (inside && i % 40 < 14) K.keys.add('arrowdown'); else K.keys.delete('arrowdown'); }
    if (how.startsWith('boost') && rel > -8 && !boosted) { k.push = 2.6; k.pushK = 1.3; boosted = true; }
    const before = k.way;
    K.ff(0.05);
    if (![k.s, k.u, k.h, k.v, k.psi, k.way].every(Number.isFinite)) { out.bad.push('not a number'); break; }
    if (k.h < -0.05) out.bad.push('under the road ' + k.h);
    if (k.way < before - 0.01) out.bad.push('backwards ' + (before - k.way));
    const apart = mod(k.way - (k.s - line) + L / 2) - L / 2;
    if (Math.abs(apart) > 0.05) out.bad.push('way and place part ' + apart);
    if (k.way - before > k.v * 0.05 / 0.35 + 0.1) out.bad.push('a leap of ' + (k.way - before));
    const now = mod(k.s - a + L / 2) - L / 2;
    if (inside) { out.deep = Math.max(out.deep, side * k.u - here.hw); }
    if (k.way - before < 0.02) still++; else still = 0;
    out.stuck = Math.max(out.stuck, still / 20);
    if (t0 === null && now > -8 && now < span) t0 = r.t;
    out.trace.push([r.t, k.way, k.u]);
    if (t0 !== null && now > span + 8 && now < span + 60) { out.t = r.t - t0; break; }
  }
  K.stick = null; K.keys.clear();
  out.laps = k.laps.length; out.lap = k.lap - (Math.floor(k.way / L) + 1); out.side = side;
  out.bad = out.bad.slice(0, 4);
  return out;
}"""


def start(p, course, speed, trial=True):
    p.ev(f"() => {{ __g.store.data.kart.speed = {speed}; void {K}.begin({{ course: '{course}', trial: {'true' if trial else 'false'} }}); }}")
    race_on(p)
    p.ev(f'() => {{ for (let i = 0; i < 60 && {K}.race.t < 0.2; i++) {K}.ff(0.25); }}')


def cuts(br):
    print('the short cuts, driven')
    p = Phone(br, {**RACED, 'kart': {'seen': ['first', 'cups'], 'races': 3}})
    p.ev("__g.openScreen('kart')")
    garage(p)
    for course, (a, b) in CUTS.items():
        for speed in (0, 3):
            start(p, course, speed)
            road = p.ev(DRIVE, [a, b, 'full', 0, 20])
            fast = p.ev(DRIVE, [a, b, 'boost-road', 0, 20])
            for how in ('slow', 'full', 'boost', 'wall', 'turnround'):
                d = p.ev(DRIVE, [a, b, how, 3.2, 30])
                name = f'{course}, class {speed}, {how}'
                check(not d['bad'] and d['t'] > 0 and d['stuck'] < 2 and d['lap'] == 0,
                      f"{name}: through in {d['t']:.2f} s (on the road {(fast if how == 'boost' else road)['t']:.2f}), {d['deep']:.1f} m off the road" + ('' if not d['bad'] else ' ' + str(d['bad'])))
        # a whole race: the computer drivers and the robot driver come by it every lap
        start(p, course, 2, trial=False)
        worst = p.ev(f"""() => {{ const K = {K}, r = K.race, still = r.karts.map(() => 0), way = r.karts.map((k) => k.way); let worst = 0;
          for (let i = 0; i < 900 && K.view === 'race'; i++) {{ K.ff(0.5, true); r.karts.forEach((k, j) => {{ still[j] = k.done === null && k.spin <= 0 && k.way - way[j] < 0.5 ? still[j] + 0.5 : 0; way[j] = k.way; worst = Math.max(worst, still[j]); }}); }}
          return [worst, K.view, r.karts.find((k) => !k.mind).laps.length, r.o.laps, r.karts.every((k) => [k.s, k.u, k.way].every(Number.isFinite))]; }}""")
        check(worst[0] < 2.5 and worst[1] == 'end' and worst[2] == worst[3] and worst[4], f'{course}: eight drivers and the robot, nobody stops; laps counted {worst[2]}/{worst[3]} (longest halt {worst[0]} s)')
    # the race of the day on each of the three: the drive is replayed by its ghost, right through the short cut
    for course, n in (('castle', 9), ('reef', 2), ('clouds', 7)):
        p.ev(f'() => {{ {K}.d.today = () => {n}; {K}.toGarage(); }}')
        garage(p)
        p.wait(1500)
        p.ev("() => document.querySelector('.kt-day').click()")      # (a finger could meet a trophy that is just being told; the finger has its own check above)
        race_on(p, f'{course}: the race of the day starts')
        check(p.ev(f'() => {K}.plan.course') == course, f'it is on the {course}')
        a, b = CUTS[course]
        trace = p.ev(f"""([a, b]) => {{ const K = {K}, r = K.race, k = r.karts.find((k) => !k.mind), L = r.road.L, line = K.land.info.start, side = (() => {{ let t = 0; for (let s = a; s < b; s++) t += r.road.bend(s); return t > 0 ? 1 : -1; }})(); const trace = [];
          for (let i = 0; i < 6000 && K.view === 'race'; i++) {{ const rel = (((k.s - a) % L) + L + L / 2) % L - L / 2, look = 4 + k.v * 0.36;
            const u = rel > -5 && rel < b - a - 6 ? side * (3 + 2.6) : r.best(k.s + look); let s = Math.max(-1, Math.min(1, (Math.atan2(u - k.u, look * 0.8) - k.psi) * 2.4 + r.road.bend(k.s + 1.5) * k.v * 0.233));
            if (r.t > 0) K.stick = {{ id: -9, x0: 0, x: Math.sign(s) * Math.abs(s) ** 0.8 * 54, y: 0 }};
            K.ff(0.1); if (rel > -5 && rel < b - a && r.t > 0) trace.push([r.t, k.way, k.u]); }}
          K.stick = null; return trace; }}""", [a, b])
        p.ev(f'() => {K}.ff(3)')
        to_the_end(p)
        p.tap('[data-do=again]')
        race_on(p)
        far = p.ev(f"""(trace) => {{ const K = {K}, r = K.race, line = K.land.info.start, own = K.rival; if (!own) return null; let far = 0, n = 0, deep = 0, i = 0;
          for (let q = 0; q < 6000 && i < trace.length && K.view === 'race'; q++) {{ while (i < trace.length && r.t >= trace[i][0] - 0.005) {{ const [t, way, u] = trace[i++], p = [0, 0, 0], g = K.cast.phantom?.p; if (!g) continue;
              r.road.place(line + way, u, 0, p); far = Math.max(far, Math.hypot(g[0] - p[0], g[2] - p[2])); n++; deep = Math.max(deep, Math.abs(u) - 3); }} K.ff(1 / 60); }}
          return [far, n, deep]; }}""", trace)
        check(bool(far) and far[1] > 10 and far[0] < 2.5 and far[2] > 0.5, f'{course}: the ghost replays the drive through the short cut {far}')
        p.ev(f'() => {{ localStorage.removeItem("fletch.ghost.day"); __g.store.data.kart.day = null; }}')


# not blank: the lower middle of the picture of the race (the road under the kart) is a picture, not one colour
PIXELS = """() => { const K = __g.kart; K.show.step(0); const c = K.show.stage.canvas, o = document.createElement('canvas'); o.width = 60; o.height = 40; const g = o.getContext('2d');
  g.drawImage(c, c.width * 0.2, c.height * 0.62, c.width * 0.6, c.height * 0.3, 0, 0, 60, 40); const d = g.getImageData(0, 0, 60, 40).data; const seen = new Set(); for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); return seen.size; }"""


def cold(br):
    print('the three circuits from a cold start')
    for course in CUTS:
        for n in (1, 2, 3):
            p = Phone(br, {**RACED, 'kart': {'seen': ['first', 'cups'], 'races': 3}})
            p.ev("__g.openScreen('kart')")
            garage(p)
            p.ev(f"() => {{ void {K}.begin({{ course: '{course}', trial: false }}); }}")
            ok = race_on(p)
            p.ev(f'() => {{ for (let i = 0; i < 80 && {K}.race.t < 3; i++) {K}.ff(0.25, true); }}')
            d = p.ev(f"() => {{ const K = {K}, r = K.race, k = r.karts.find((k) => !k.mind), w = r.road.at(k.s, {{ p: [0, 0, 0], R: [1, 0, 0], N: [0, 1, 0], T: [0, 0, -1] }}); return [K.landId, !!K.land && !K.land.freed, k.h, Math.abs(k.u) < w.hw + 0.5, w.p.every(Number.isFinite)]; }}")
            seen = p.ev(PIXELS) if os.environ.get('KART_REAL') else None
            check(ok and d[0] == course and d[1] and abs(d[2]) < 0.05 and d[3] and d[4] and (seen is None or seen > 5), f'{course}, cold start {n}: on the road, the land is there' + ('' if seen is None else f' ({seen} colours under the kart)'))
            shot(p, f'cold-{course}-{n}')
            p.ctx.close()


def small(br):
    print('the tile on small screens')
    for w, h, lang in ((320, 568, 'de-DE'), (412, 860, 'fr-CH'), (640, 312, 'de-DE'), (844, 390, 'ar')):
        p = Phone(br, {**RACED, 'kart': {'seen': ['first'], 'races': 3}}, w=w, h=h, lang=lang, query='?debug&ads=off&nolite')
        p.ev("__g.openScreen('kart')")
        garage(p)
        p.wait(600)
        bad = p.ev(APART, ['.kt-day', '.kt-head .kt-round', '.kt-purse', '.kt-arrow', '.kt-dock'])
        check(not bad, f'{w}x{h} {lang}: the tile stands free ' + '; '.join(bad[:4]))
        p.ctx.close()

    # a warning and the steering hint: never one over the other (360x640, the first race)
    p = Phone(br, {**RACED, 'kart': {'seen': ['first']}}, w=360, h=640)
    p.ev("__g.openScreen('kart')")
    garage(p)
    p.ev(f"() => {{ void {K}.begin({{ course: 'castle', trial: false }}); }}")
    race_on(p)
    p.ev(f"() => {{ for (let i = 0; i < 80 && {K}.race.t < 2; i++) {K}.ff(0.25, true); {K}.race.threat = () => ({{ kind: 'straight', far: 6, side: 0 }}); {K}.ff(0.2); }}")
    p.wait(500)
    both = p.ev("() => { const w = document.querySelector('.kt-warn.on'), h = document.querySelector('.kt-hint'); return [!!w, h ? getComputedStyle(h).visibility : 'none']; }")
    check(both[0] and both[1] in ('hidden', 'none'), f'360x640: the hint makes room for a warning {both}')
    p.ctx.close()


def main():
    parts = {'photo': photo, 'day': day, 'small': small, 'cuts': cuts, 'cold': cold}
    want = [a for a in sys.argv[1:] if a in parts] or list(parts)
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
        for part in want:
            parts[part](br)
        br.close()
    done()


if __name__ == '__main__':
    main()
