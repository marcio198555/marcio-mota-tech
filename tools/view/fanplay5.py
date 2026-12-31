"""Plays the fan modes: python3 fanplay5.py TAG [style= view=...] parts=free,max,gold,clean,tower → review/v5/_fpTAG.jpg"""
import sys; sys.path.insert(0, '/home/claude/v5'); A = [a for a in sys.argv[1:] if '=' not in a]; K = dict(a.split('=') for a in sys.argv[1:] if '=' in a); sys.argv = ['x']
import gallery as Q
tag = A[0] if A else ''; w = int(K.pop('w', 390)); h = int(K.pop('h', 844)); lang = K.pop('lang', 'fr-CH'); parts = K.pop('parts', 'free,max,gold,clean,tower').split(',')
FAN = {'free': {'size': 2, 'grade': 1, 'won': 12, 'seed': 7, 'best': {}, 'done': {}}, 'gold': {'at': 6, 'stars': {}}, 'clean': {'best': 12, 'seed': 0, 'i': 0, 'arrows': 0, 'from': 0}, 'tower': {'floor': 2, 'best': 2, 'hearts': 3, 'turn': 0, 'saved': False}}
g = Q.G('fp' + tag, w=w, h=h, lang=lang, save={'level': 64, 'fan': FAN}, **K); ev = g.ev
TAP = "() => { const p = __g.play; if (!p || p.done || p.over) return -1; const f = p.fan; const free = p.board.freeArrows(); const id = f && f.gold >= 0 ? (free.find((i) => i === f.gold) ?? free.find((i) => f.need.has(i)) ?? free[0]) : p.board.bestHint(); __g.tap(id); return p.board.remaining; }"
def state(): return ev("() => { const p = __g.play; return p && p.fan ? [p.fan.kind, p.fan.title, p.hearts, p.gone.length, p.total, p.board.remaining, p.done, p.over, document.querySelector('#h-tag').textContent, document.querySelector('#h-name').textContent] : null; }")
def play(): ev("document.querySelector('#scr-fans [data-do=play]').click()")
def taps(n, gap=90):
    for _ in range(n):
        r = ev(TAP); g.wait(gap)
        if r in (-1, 0): break
if 'free' in parts:
    ev("__g.openScreen('free')"); g.wait(300); play(); g.shot('free-L', ms=1200); taps(20); g.shot('free-half', ms=200); print(state())
if 'max' in parts:
    ev("() => { __g.store.data.fan.free.size = 5; __g.openScreen('free'); }"); g.wait(300); play(); g.shot('max-all', ms=900); g.shot('max-near', ms=2800); taps(30, 60); g.shot('max-30', ms=300); print(state()); print('zoom', ev("[__g.view.fitCell, __g.view.zoomed, __g.view.seen().map((x) => Math.round(x))]"))
    ev("__g.view.resetZoom()"); g.shot('max-fit', ms=400)
if 'gold' in parts:
    ev("__g.openScreen('gold')"); g.wait(300); play(); g.shot('gold', ms=1500); taps(2); g.shot('gold-2', ms=300); print(state())
    ev("() => { const p = __g.play; const id = p.board.freeArrows().find((i) => !p.fan.need.has(i) && i !== p.fan.gold); if (id !== undefined) __g.tap(id); }"); g.shot('gold-extra', ms=250); taps(40); g.shot('gold-free', ms=500); g.shot('gold-won', ms=3200); print(state())
if 'clean' in parts:
    ev("() => { __g.ui.closeModal(false); __g.openScreen('clean'); }"); g.wait(300); play(); g.wait(900); taps(5); g.shot('clean', ms=200); taps(60); g.wait(1200); g.shot('clean-2', ms=300); taps(5); print(state())
    ev("() => { const p = __g.play; const a = p.board.arrows.find((a) => a && !p.board.isFree(a.id)); __g.tap(a.id); }"); g.shot('clean-end', ms=1600)
if 'tower' in parts:
    ev("() => { __g.ui.closeModal(false); __g.openScreen('tower'); }"); g.wait(300); play(); g.shot('floor3', ms=1200); print(state()); taps(40); g.shot('climb-a', ms=1000); g.shot('climb-b', ms=350); g.wait(1500); g.shot('floor4', ms=600); print(state())
    taps(60); g.wait(3000); g.shot('floor5-clock', ms=600); print(state(), ev("__g.play.fan.left"))
    ev("() => { __g.play.fan.left = 9000; }"); g.wait(400); g.shot('clock-low', ms=300); ev("() => { __g.play.fan.left = 50; }"); g.shot('late', ms=700); g.wait(2500); print(state())
    ev("() => { __g.play.hearts = 1; __g.store.data.fan.tower.hearts = 1; const p = __g.play; const a = p.board.arrows.find((a) => a && !p.board.isFree(a.id)); __g.tap(a.id); }"); g.shot('fell', ms=1700); print(ev("JSON.stringify(__g.store.data.fan.tower)"))
g.end(8)
