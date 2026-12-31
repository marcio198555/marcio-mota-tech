"""Pictures of the games on the island: python3 game5.py TAG n=3 [w= h= theme=light style=pure lang= hour=day|night] [parts=build,ready,run,out,blocked,fall,win,end]
The clock of the page is moved by hand, so that slow drawing here changes nothing. Pictures /tmp/g5-TAG-<part>.png and the sheet /tmp/g5-TAG.png."""
import sys, json, time, os, io
sys.argv, A = [sys.argv[0]], sys.argv[1:]
sys.path.insert(0, '/home/claude/v5')
import importlib.util
spec = importlib.util.spec_from_file_location('gal', '/home/claude/v5/gallery.py'); src = open('/home/claude/v5/gallery.py').read().split("if __name__ == '__main__'")[0]
ns = {'__name__': 'gal'}; exec(compile(src.split('\nfor a in sys.argv')[0], 'gallery', 'exec'), ns); G = ns['G']
from PIL import Image
tag = A[0]; o = dict(a.split('=', 1) for a in A[1:]); n = int(o.get('n', 3)); parts = o.get('parts', 'build,ready,run,out,blocked,fall,win,end').split(',')
W, H = int(o.get('w', 390)), int(o.get('h', 844)); S = {k: o[k] for k in ('theme', 'style') if k in o}; hour = o.get('hour', 'day')
os.environ.setdefault('DSF', '1.5')
HERE = [] if o.get('new') else list(json.load(open('/home/claude/wt/v5/game/assets/toys/toys.json')))
g = G('g5' + tag, w=W, h=H, lang=o.get('lang', 'fr-CH'), save={'level': 60, 'pics': {str(i): 3 for i in range(1, 30)}, 'isle': {'told': 3, 'here': HERE}}, **S); names = []
def ev(js, a=None): return g.ev(js, a)
t0 = time.time(); ev("__g.openScreen('isle')"); g.p.wait_for_function("() => __g.isle.life && document.querySelector('.is-page.on')", timeout=90000)
ev("h => { const I = __g.isle; I.hour = h; I.dark = h === 'night' ? 1 : 0; I.show.stop(); }", hour)
ev("""() => { const I = __g.isle; window.ff = (secs, dt = 1 / 30) => { const s = I.show.stage, d = s.draw; s.draw = () => {}; for (let i = 0; i < Math.round(secs / dt); i++) I.show.step(dt); s.draw = d; I.show.stop(); };
 window.snap = () => { I.show.step(0.0001); I.show.stop(); }; }""")
def shot(name):
    ev('snap()'); g.p.wait_for_timeout(120); f = f'/tmp/g5-{tag}-{name}.png'; g.p.screenshot(path=f); names.append(f); print(name, round(time.time() - t0), 's', ev("() => { const I = __g.isle, r = I.game && I.game.game && (I.game.game.raft || I.game.game.seek || I.game.game.race || I.game.game.nest); return JSON.stringify({ tri: Math.round(I.land.stats.triangles / 1000), calls: I.land.stats.calls, st: r && r.state, left: r && (r.left ?? r.found), t: r && +(r.time ?? r.clock).toFixed(2), hero: r && r.hero && [r.hero.x, r.hero.y, r.hero.z].map((v) => +v.toFixed(2)), hs: r && r.hero && r.hero.state, rk: r && r.racers && [r.rankOf(0), r.racers.map((q) => +q.s.toFixed(1)).join(' '), r.racers[0].chain] }); }"))
if 'home' in parts: ev('ff(4)'); shot('home')
kind = o.get('kind', 'raft'); hero = o.get('hero')
if hero: ev("k => { __g.isle.save.hero = k; }", hero)
ok = ev("async ([k, n]) => { const p = __g.isle.play(k, n); return await p; }", [kind, n]); print('play', ok)
ev("() => { __g.isle.show.stop(); }")
if kind == 'seek':
    ev("() => { __g.isle.show.stop(); }")
    walk = "secs => { const g = __g.isle.game.game, s = g.seek; for (let i = 0; i < secs * 30; i++) { const n = s.nearest(); if (n && !s.way.length && s.hero.state === 'ground') g.f.h.cam && s.send(n.h.x, n.h.z); ff(1 / 30); } }"
    if 'ready' in parts: ev('ff(2.2)'); shot('ready')
    if 'call' in parts: ev("() => { for (let i = 0; i < 300 && !__g.isle.game.game.calling; i++) ff(1 / 30); ff(.4); }"); shot('call')
    if 'walk' in parts: ev("() => { const s = __g.isle.game.stick; s.x = 0.5; s.y = -0.85; s.on = true; ff(1.1); }"); shot('walk'); ev("() => { const s = __g.isle.game.stick; s.x = s.y = 0; s.on = false; }")
    if 'near' in parts: ev("() => { const s = __g.isle.game.game.seek; const n = s.nearest(); s.send(n.h.x, n.h.z); for (let i = 0; i < 400 && s.nearest().far > 1.6 && s.found === 0; i++) ff(1 / 30); }"); shot('near')
    if 'found' in parts: ev("() => { const s = __g.isle.game.game.seek; const k = s.found; for (let i = 0; i < 200 && s.found === k; i++) { const n = s.nearest(); if (!s.way.length) s.send(n.h.x, n.h.z); ff(1 / 30); } ff(.35); }"); shot('found')
    if 'line' in parts: ev("() => { const s = __g.isle.game.game.seek; for (let i = 0; i < 900 && s.found < 3; i++) { const n = s.nearest(); if (!s.way.length) s.send(n.h.x, n.h.z); ff(1 / 30); } s.way = []; s.send(1.5, 4.2); ff(1.3); }"); shot('line')
    if 'win' in parts: ev("() => { const s = __g.isle.game.game.seek; for (let i = 0; i < 1500 && s.state === 'play'; i++) { const n = s.nearest(); if (n && !s.way.length) s.send(n.h.x, n.h.z); ff(1 / 30); } ff(1.9); }"); shot('win')
    if 'end' in parts: ev('ff(2.2)'); g.p.wait_for_timeout(1300); shot('end')
    parts = []
if kind == 'little':
    for b in [int(x) for x in o.get('boards', '0').split(',')]:
        ev("b => { const I = __g.isle, G = I.game.game; I.save.little.boards = b; I.save.little.step = Number(new URLSearchParams(location.search).get('st')) || 4; G.guests = []; G.count = b % 5; G.begin(); window.L = G; }", b)
        if 'come' in parts: ev('ff(.62)'); shot(f'come{b}')
        ev("() => { for (let i = 0; i < 200 && L.nest.state === 'come'; i++) ff(1 / 30); ff(.3); }")
        if 'play' in parts: shot(f'play{b}')
        if 'stuck' in parts: ev("() => { const n = L.nest, q = n.worms.find((w) => !n.board.canLeave(w.id)); if (q) { n.touch(q); ff(.2); } }"); shot(f'stuck{b}'); ev('ff(.8)')
        if 'go' in parts: ev("() => { const n = L.nest, q = n.worms.find((w) => w.state === 'lie' && n.board.canLeave(w.id)); n.touch(q); ff(.26); }"); shot(f'go{b}'); ev('ff(.42)'); shot(f'pop{b}')
        ev("() => { const n = L.nest; for (let i = 0; i < 900 && n.state === 'play'; i++) { const q = n.worms.find((w) => w.state === 'lie' && n.board.canLeave(w.id)); if (q && i % 12 === 0) n.touch(q); ff(1 / 30); } }")
        if 'dance' in parts: ev('ff(1.9)'); shot(f'dance{b}'); ev('ff(1.4)'); shot(f'more{b}')
        if 'fly' in parts: ev("() => { L.onward(); ff(1.3); }"); shot(f'fly{b}')
    if 'hand' in parts: ev("() => { for (let i = 0; i < 1200 && L.nest.shown < 2; i++) ff(1 / 30); ff(.3); }"); g.p.wait_for_timeout(500); shot('hand')
    if 'night' in parts: ev("() => { L.night(); __g.isle.dark = 1; ff(5); }"); shot('night')
    parts = []
if kind == 'race':
    ev("() => { __g.isle.show.stop(); window.drive = (secs, skill = 1) => { const G = __g.isle.game.game, L = G.track.long; for (let i = 0; i < secs * 30; i++) { const R = G.race, me = R.racers[0], at = ((me.s % L) + L) % L; const nx = R.signs.filter((q) => q.s > at + 0.4).sort((a, b) => a.s - b.s)[0]; if (nx && nx.s - at < 7) { const row = R.signs.filter((q) => q.row === nx.row), good = row.filter((q) => q.points === 0); const pick = skill ? good[0] : row.find((q) => q.points === 2) || row[0]; if (pick) R.aim = pick.u; } ff(1 / 30); } }; }")
    if 'front' in parts: ev('ff(1.4)'); shot('front')
    if 'count' in parts: ev("() => { const G = __g.isle.game.game; while (G.go - G.at > 1.0) ff(1 / 30); ff(.12); }"); shot('count')
    ev("() => { const G = __g.isle.game.game; while (G.race.state === 'count') ff(1 / 30); }")
    if 'run' in parts: ev('drive(1.5)'); shot('run')
    if 'boost' in parts: ev("() => { const G = __g.isle.game.game; for (let i = 0; i < 90 && (G.race.racers[0].push < .55 || G.race.time < 4); i++) drive(1 / 30); }"); shot('boost'); ev('drive(.5)'); shot('boost2')
    if 'hit' in parts: ev("() => { const G = __g.isle.game.game; for (let i = 0; i < 160 && G.race.racers[0].brake <= 0; i++) drive(1 / 30, 0); ff(.12); }"); shot('hit')
    if 'hop' in parts: ev("() => { const G = __g.isle.game.game; G.jump(); ff(.3); }"); shot('hop')
    if 'gold' in parts: ev("() => { const G = __g.isle.game.game; for (let i = 0; i < 1500 && G.race.racers[0].ride <= 0; i++) drive(1 / 30); drive(.35); }"); shot('gold1'); ev('drive(.8)'); shot('gold2')
    for q in [x for x in parts if x.startswith('at')]:
        ev("w => { const G = __g.isle.game.game; for (let i = 0; i < 900 && G.race.racers[0].s < w * G.track.long; i++) drive(1 / 30); }", float(q[2:])); shot(q)
    if 'far' in parts: ev('drive(7)'); shot('far1'); ev('drive(5)'); shot('far2')
    if 'win' in parts or 'end' in parts: ev("() => { const G = __g.isle.game.game; for (let i = 0; i < 1800 && G.race.state !== 'over'; i++) drive(1 / 30); ff(1.5); }")
    if 'win' in parts: shot('win')
    if 'end' in parts: ev('ff(2.6)'); g.p.wait_for_timeout(1300); shot('end')
    parts = []
near = "() => { const r = __g.isle.game.game.raft; return r.board.freeArrows()[0]; }"
stuck = "() => { const r = __g.isle.game.game.raft; return (r.board.arrows.find((a) => a && !r.board.canLeave(a.id)) || { id: -1 }).id; }"
if 'build' in parts:
    ev('ff(.55)'); shot('build1'); ev('ff(.7)'); shot('build2')
if kind == 'raft': ev("() => { const r = () => __g.isle.game.game.raft; for (let i = 0; i < 200 && r().state === 'build'; i++) ff(.05); ff(.5); }")
if 'ready' in parts: shot('ready')
if 'run' in parts: ev("id => { const r = __g.isle.game.game.raft; r.send(id); ff(.16); }", ev(near)); shot('run')
if 'out' in parts:
    ev("() => { const r = __g.isle.game.game.raft; if (r.sent < 0) r.send(r.board.freeArrows()[0]); const n = r.left; for (let i = 0; i < 90 && r.left === n; i++) ff(1 / 30); ff(.22); }"); shot('out1'); ev('ff(.2)'); shot('out2'); ev('ff(.25)'); shot('out3')
if 'blocked' in parts:
    ev("id => { const r = __g.isle.game.game.raft; if (id < 0) return; ff(.6); r.send(id); const s = r.slips; for (let i = 0; i < 90 && r.slips === s; i++) ff(1 / 30); ff(.12); }", ev(stuck)); shot('blocked')
if 'fall' in parts:
    ev("() => { const G = __g.isle.game, r = G.game.raft; ff(1); G.stick.x = 1; G.stick.y = 0.1; for (let i = 0; i < 120 && r.hero.state !== 'wet'; i++) ff(1 / 30); G.stick.x = G.stick.y = 0; ff(.14); }"); shot('fall')
if 'win' in parts or 'end' in parts:
    ev("() => { const r = __g.isle.game.game.raft; ff(1.6); for (let i = 0; i < 1500 && r.state === 'play'; i++) { if (r.sent < 0 && r.hero.state === 'ground') { const f = r.board.freeArrows(); if (f.length) r.send(f[0]); } ff(1 / 30); } ff(.5); }")
    if 'win' in parts: shot('win')
    if 'end' in parts: ev('ff(2.2)'); g.p.wait_for_timeout(1300); shot('end')
print('errors', g.errs[:5]); g.br.close(); g.pw.stop()
I = [Image.open(f).convert('RGB') for f in names]; h = 900; I = [i.resize((round(i.width * h / i.height), h), Image.LANCZOS) for i in I]; Z = Image.new('RGB', (sum(i.width + 6 for i in I), h), '#888'); x = 0
for i in I: Z.paste(i, (x, 0)); x += i.width + 6
Z.save(f'/tmp/g5-{tag}.png'); print(Z.size)
