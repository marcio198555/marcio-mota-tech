"""The pages of the fan modes: python3 fans5.py TAG style=family|pure theme= lang= w= h= → /home/claude/review/v5/_fansTAG.jpg"""
import sys; sys.path.insert(0, '/home/claude/v5'); A = [a for a in sys.argv[1:] if '=' not in a]; K = dict(a.split('=') for a in sys.argv[1:] if '=' in a); sys.argv = ['x']
import gallery as Q
tag = A[0] if A else ''; w = int(K.pop('w', 390)); h = int(K.pop('h', 844)); lang = K.pop('lang', 'fr-CH'); parts = K.pop('parts', 'home,hub,free,big,gold,clean,tower,ground').split(',')
FAN = {'free': {'size': 2, 'grade': 1, 'won': 12, 'seed': 7, 'best': {'2-1': 154}, 'done': {'2-1': 5}}, 'gold': {'at': 14, 'stars': {str(i): 3 if i % 4 else 2 for i in range(1, 14)}}, 'clean': {'best': 212, 'seed': 0, 'i': 0, 'arrows': 0}, 'tower': {'floor': 23, 'best': 27, 'hearts': 2, 'turn': 0, 'saved': False}}
g = Q.G('fans' + tag, w=w, h=h, lang=lang, save={'level': 64, 'fan': FAN}, **K)
for p in parts:
    if p == 'home': g.shot('home', ms=1300)
    elif p == 'big': g.ev("() => { __g.store.data.fan.free.size = 5; __g.openScreen('free'); }"); g.shot('free-max', ms=700)
    elif p == 'ground': g.ev("() => { Object.assign(__g.store.data.fan.tower, { floor: 0, best: 0, hearts: 3 }); __g.openScreen('tower'); }"); g.shot('tower-new', ms=900)
    elif p == 'top': g.ev("() => { Object.assign(__g.store.data.fan.tower, { floor: 98, best: 98, hearts: 3 }); __g.openScreen('tower'); }"); g.shot('tower-top', ms=900)
    else: g.shot(p, f"__g.openScreen('{'fans' if p == 'hub' else p}')", 900)
g.end(8)
