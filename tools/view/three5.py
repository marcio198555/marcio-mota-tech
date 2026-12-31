"""The 3D pages quickly: python3 three5.py TAG [style=family] [theme=dark] [lang=fr-CH] [w=390] [h=844] [n=7] [parts=play,win] ; pictures review/v5/_t5TAG.jpg"""
import sys, json, time
sys.argv, args = sys.argv[:1], sys.argv[1:]
import gallery as G
tag = next((a for a in args if '=' not in a), ''); K = dict(a.split('=') for a in args if '=' in a)
st = K.get('style', 'family'); w, h = int(K.get('w', 390)), int(K.get('h', 844)); n = int(K.get('n', 7)); parts = K.get('parts', 'play,win').split(',')
if K.get('egg'): G.BASE += '&eggland=' + K['egg'] + (('&skin=' + K['skin']) if K.get('skin') else '')
g = G.G('t5' + tag, style=st, view='3d', theme=K.get('theme', 'dark'), w=w, h=h, lang=K.get('lang', 'fr-CH'), save={'d3': {'family': {'level': n, 'stars': {}}, 'pure': {'level': n, 'stars': {}}}})
t0 = time.time()
g.ev("__g.mode3.start()")
for _ in range(400):
    if g.ev("(() => { const p = __g.mode3.page && __g.mode3.page.play; return !!(p && p.open); })()"): break
    g.wait(150)
print('open after', round(time.time() - t0, 1)); g.wait(300); g.shot('open', ms=100)
for _ in range(int(K.get('taps', 5))):
    g.ev("(() => { const p = __g.mode3.page.play; const f = p.board.frees(); if (f.length) p.tap(f[0]); })()"); g.wait(350)
g.wait(1200); g.shot('play', ms=100)
if 'win' in parts:
    if st == 'family': g.ev("(() => { const q = __g.mode3.page; q.guess(q.riddle.key, document.querySelector('.box-name')); })()")
    else: g.ev("(() => { const p = __g.mode3.page.play; let k = 0; const go = () => { const f = p.board.frees(); if (f.length && k++ < 400) { p.tap(f[0]); setTimeout(go, 60); } }; go(); })()")
    for _ in range(300):
        if g.ev("!!document.querySelector('.box-name.next')"): break
        g.wait(200)
    g.wait(2600); g.shot('win', ms=100)
g.end()
