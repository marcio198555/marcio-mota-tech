"""Pictures for the cards of the games of the island: python3 cards5.py [raft] [seek] [race] → /home/claude/v5/ui/game-<name>.png and game/assets/ui/game-<name>.webp"""
import sys; WANT = sys.argv[1:] or ['raft', 'seek', 'race']; sys.argv = ['x']; sys.path.insert(0, '/home/claude/v5'); import json, os
os.environ['DSF'] = '2'
src = open('/home/claude/v5/gallery.py').read().split("if __name__ == '__main__'")[0]; ns = {'__name__': 'g'}; exec(compile(src, 'g', 'exec'), ns); G = ns['G']
from PIL import Image
HERE = list(json.load(open('/home/claude/wt/v5/game/assets/toys/toys.json')))
g = G('cards', w=480, h=230, save={'level': 60, 'pics': {str(i): 3 for i in range(1, 30)}, 'isle': {'told': 3, 'here': HERE}})
ev = g.ev; ev("__g.openScreen('isle')"); g.p.wait_for_function("() => __g.isle.life && document.querySelector('.is-page.on')", timeout=90000)
ev("""() => { const I = __g.isle; I.hour = 'day'; I.dark = 0; I.show.stop(); window.ff = (secs, dt = 1 / 30) => { const s = I.show.stage, d = s.draw; s.draw = () => {}; for (let i = 0; i < Math.round(secs / dt); i++) I.show.step(dt); s.draw = d; I.show.stop(); };
 window.snap = () => { I.show.step(.0001); I.show.stop(); }; const st = document.createElement('style'); st.textContent = '.ip,.is-top,.is-bar,.is-hint{display:none!important}'; document.head.append(st);
 window.fix = (v) => { const c = I.cam; c.set(v); const F = I.show.stage.glass().focus, f = I.game.game.film || {}; Object.assign(F, { at: c.far, zone: f.zone ?? 3, blur: (f.blur ?? 1.2) * .8, wide: 11 }); I.land.sight = [0, 0, 0, 0]; c.lift = 0; I.up = 0; c.__s = c.__s || c.step; c.step = () => {}; const G = I.game.game; if (G.camera) G.camera = () => {}; if (G.view) G.view = () => {}; }; window.loose = () => { const c = I.cam; if (c.__s) { c.step = c.__s; c.__s = null; } }; }""")
def shot(n):
    ev('snap()'); g.p.wait_for_timeout(150); f = f'/home/claude/v5/ui/game-{n}.png'; g.p.screenshot(path=f); Image.open(f).convert('RGB').save(f'/home/claude/wt/v5/game/assets/ui/game-{n}.webp', quality=82, method=6); print(n, os.path.getsize(f'/home/claude/wt/v5/game/assets/ui/game-{n}.webp') // 1024, 'KB')
def play(k, n=0): ev("async ([k, n]) => { loose(); if (__g.isle.game) __g.isle.game.back(); __g.isle.show.stop(); await __g.isle.play(k, n); __g.isle.show.stop(); }", [k, n])
if 'raft' in WANT:
    play('raft', 5); ev("() => { const r = () => __g.isle.game.game.raft; for (let i = 0; i < 200 && r().state === 'build'; i++) ff(.05); ff(.6); const R = r(); R.send(R.board.freeArrows()[1] ?? R.board.freeArrows()[0]); const n = R.left; for (let i = 0; i < 90 && R.left === n; i++) ff(1 / 30); ff(.12); const c = __g.isle.cam; fix({ far: 4.7, pitch: .50, y: -1.55, x: c.x - .1, z: c.z - .4 }); }"); shot('raft')
if 'seek' in WANT:
    play('seek'); ev("""() => { const G = __g.isle.game.game, s = G.seek; for (let i = 0; i < 1400 && s.found < 4; i++) { const n = s.nearest(); if (!s.way.length) s.send(n.h.x, n.h.z); ff(1 / 30); } s.next = 99; s.way = []; s.send(3.6, 2.2); for (let i = 0; i < 300 && s.way.length; i++) ff(1 / 30); s.send(-1.6, 3.1); ff(1.15); G.calling = null;
 const H = s.hero, I = __g.isle, d = I.life.of(I.hero) || I.life.all[0]; const o = { ...d, x: H.x, z: H.z, y: H.y + .4, size: .42 }; let best = [9e9, 0]; for (let k = 0; k < 36; k++) { const yaw = H.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .12; const bad = Math.abs(yaw - H.yaw) * .5 + I.between(o, yaw, 3.4, .22) * 1; if (Math.abs(yaw - H.yaw) < 1.4 && bad < best[0]) best = [bad, yaw]; } fix({ x: H.x - .35 * Math.sin(H.yaw), z: H.z - .35 * Math.cos(H.yaw), y: H.y + .12, far: 3.0, pitch: .2, yaw: best[1] }); }"""); shot('seek')
if 'race' in WANT:
    play('race', 2); ev("() => { const G = __g.isle.game.game; ff(1.4); const c = __g.isle.cam; fix({ far: c.far * .74, pitch: c.pitch * .8, y: c.y + .08, x: c.x, z: c.z }); }"); shot('race')
if 'little' in WANT:
    B = int(os.environ.get('BOARD', 8)); play('little'); ev("""(B) => { const I = __g.isle, G = I.game.game; I.save.little.boards = B; G.guests = []; G.bag = ['rabbit', 'panda', 'frog', 'lion']; G.count = 1; G.begin(); const n = () => G.nest;
 for (let i = 0; i < 200 && n().state === 'come'; i++) ff(1 / 30); ff(.3); let k = 0; for (let i = 0; i < 400 && k < 2; i++) { const q = n().worms.find((w) => w.state === 'lie' && n().board.canLeave(w.id)); if (q && i % 14 === 0) { n().touch(q); k++; } ff(1 / 30); } ff(3.2);
 for (const m of G.meshes) m.blink = 2; G.hand.classList.remove('on'); const c = I.cam; fix({ far: 3.55, pitch: .46, y: c.goal.y + .16, x: c.goal.x + .1, z: c.goal.z + .1 }); }""", B); shot('little')
print(g.errs[:3]); g.br.close(); g.pw.stop()
I = [Image.open(f'/home/claude/v5/ui/game-{n}.png').convert('RGB') for n in WANT]; Z = Image.new('RGB', (I[0].width, sum(i.height + 6 for i in I))); y = 0
for i in I: Z.paste(i, (0, y)); y += i.height + 6
Z.save('/tmp/cards.png')
