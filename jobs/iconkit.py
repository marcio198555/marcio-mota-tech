import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../toys')
import studio as S, bpy, numpy as np
from toykit import *
from t_fox import fox
from t_ani import *
def arrow(c, L_=1.0, r=.17):
    t = Toy('arrow'); t.lump(c, cap((-L_, 0, 0), (L_ * .45, 0, 0), r), ball((-L_, 0, 0), r * 1.62), k=.06, rough=.004); t.lump(c, ext((L_ * .66, 0, 0), [(-.24, -.40), (.44, 0), (-.24, .40)], r * .92, .11), rough=.004); return t
def make(var, px, spp):
    s = S.reset(px, px, spp); S.world('#E2DAFF', '#7A62F2', 1.0); S.floor({3: '#7B5CFF', 4: '#16B5C9', 5: '#FF6FA8'}.get(var, '#6F5CF0'), wall=3.2, y=-3); S.area((.4, -7.4, .8), (0, 0, -.5), 3.2, 150, '#FFF6E6')
    r = fox().mesh(h=.012 if px > 300 else .02); v, _ = pose(r, face(.85, 0, dict(head=(0, 0, -7)))); r['v'] = v; o = S.add(r, 'fox'); o.location = (0, .55, .02); o.scale = (1.62,) * 3
    a = S.add(arrow('yellow', 1.12, .20).mesh(h=.014 if px > 300 else .022), 'arrow'); a.location = (.10, -.95, -.70); a.rotation_euler = (0, math.radians(-13), 0); a.scale = (1.0,) * 3
    p = Toy('p'); p.lump('orange', ell((0, 0, 0), (.20, .21, .20)), ell((0, -.16, -.22), (.17, .15, .19)), k=.12, rough=.004, paint=[('cocoa', [ball((0, -.24, -.26), .26)], .05)]); q = p.mesh(h=.02)
    for x in (-.60, .46): h = S.add(q, 'paw'); h.location = (x, -1.12, -.70 + math.tan(math.radians(13)) * x + .30); h.scale = (.92,) * 3
    S.area((-3.0, -4.4, 4.4), (0, 0, .2), 2.6, 330, '#FFF1DE'); S.area((4.2, -2.8, 1.8), (0, 0, 0), 3, 95, '#A9BCFF'); S.area((2.2, 2.6, 3.6), (0, 0, .3), 1.8, 260, '#FFD9F2'); S.camera((0, -8.2, .55), (0, 0, .13), 100)
if __name__ == '__main__': make(int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])); t = time.time(); S.shoot(f'/home/claude/icon/icon{sys.argv[1]}-{sys.argv[2]}.png'); print(round(time.time() - t))
