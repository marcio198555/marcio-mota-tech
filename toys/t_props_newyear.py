from toykit import *
from t_rest import snowman
from t_ani import koala, lion, dogface
from t_one import catface
def partyhat_on(t, p, c, d, tilt=0, q=1, bone='head'):
    x, y, z = p; R = (0, 0, tilt); up = rotm(R) @ np.array([0, 1, 0]); at = lambda s: tuple(np.array(p) + up * s); t.lump(c, cone(at(.20 * q), .175 * q, .018, .21 * q, .012, R), bone=bone, rough=0, paint=[(d, [box(at(s * q), (.4, .028 * q, .4), .004, (0, 0, tilt + 24)) for s in (.05, .17, .29)], .01)]); t.lump(d, ball(at(.42 * q), .058 * q), bone=bone, rough=.02, freq=12); return t
def bald(): t = snowman(); t.lumps = [l for l in t.lumps if l['bone'] != 'hat']; return t
def tophat(): t = snowman(); t.lumps = [l for l in t.lumps if l['bone'] == 'hat']; return t
def rocket():
    t = Toy('rocket'); t.lump('#F2454E', cyl((0, .22, 0), .13, .24, .03), rough=0, mat='gloss', paint=[('white', [box((0, y, 0), (1, .05, 1), .005, (0, 0, 20)) for y in (.05, .23, .41)], .01)]); t.lump('#FFD23A', cone((0, -.06, 0), .15, .09, .05, .01), rough=0); t.lump('tan', cap((.10, .1, 0), (.10, -.55, 0), .018), rough=0); return t
def cottage(wall='#FFD9A8', roof='#D9534F', seed=1):
    t = Toy('cottage'); t.lump(wall, ext((0, 0, 0), [(-.60, -1), (.60, -1), (.60, .02), (0, .60), (-.60, .02)], .46, .03), rough=.008); q = 44; W = dict(mat='light', rough=0, solid=False)
    for s in (1, -1): t.lump(roof, box((s * .355, .30, 0), (.50, .045, .58), .03, (0, 0, -s * q)), rough=.004); t.lump('#F7FBFF', box((s * .335, .385, 0), (.46, .055, .60), .055, (0, 0, -s * q)), *[ell((s * (.16 + .27 * k), .20 + .36 - .27 * k + .01, .60), (.13, .075, .06)) for k in range(3)], k=.05, rough=.012)
    t.lump('#F7FBFF', ell((0, .66, 0), (.12, .07, .60)), rough=.01); t.lump('#A65B45', box((.34, .62, -.10), (.075, .17, .075), .02), rough=.004); t.lump('#F7FBFF', ell((.34, .82, -.10), (.105, .05, .105)), rough=0)
    for x, y in ((-.32, -.32), (.32, -.32), (0, .16)): t.lump('#FFD873', box((x, y, .47), (.115, .13, .02), .02), **W); t.lump('#7A4A34', box((x, y, .49), (.012, .13, .012), .004), box((x, y, .49), (.115, .012, .012), .004), box((x, y - .155, .50), (.15, .022, .03), .008), k=0, rough=0); t.lump('white', ell((x, y - .128, .505), (.13, .022, .035)), rough=0)
    t.lump('#8A4B3A', box((0, -.76, .47), (.15, .25, .025), .03), ell((0, -.52, .47), (.15, .13, .025)), k=.02, rough=.004); t.lump('gold', ball((.09, -.76, .51), .022), mat='metal', rough=0); return t
def tower():
    """Clock tower with a face. Bones: minute, hour (turn around z), bell."""
    t = Toy('tower'); C = (0, .30, .335); t.lump('#F3C9A0', box((0, -.15, 0), (.33, .86, .33), .03), rough=.01, paint=[('#D98E6A', [box((0, y, 0), (1, .018, 1)) for y in (-.95, -.68, -.40, -.12)], .02)]); t.lump('#C8604E', box((0, .72, 0), (.40, .045, .40), .02), box((0, -.05, 0), (.37, .035, .37), .02), rough=.004); [t.lump('#F3C9A0', box((x, .93, z), (.045, .20, .045), .015), rough=0) for x in (.29, -.29) for z in (.29, -.29)]
    t.lump('#3F6FC4', cone((0, 1.36, 0), .46, .02, .25, .03), rough=.004); t.lump('#F7FBFF', cone((0, 1.40, 0), .40, .015, .235, .03), *[ell((.40 * math.cos(a), 1.16, .40 * math.sin(a)), (.13, .05, .13)) for a in np.arange(9) * .698], k=.06, rough=.012); t.lump('gold', ball((0, 1.67, 0), .055), mat='metal', rough=0)
    b = t.bone('bell', (0, 1.10, 0)); t.lump('gold', lathe((0, .93, 0), [(0, .13), (.07, .11), (.10, 0), (.15, -.11), (0, -.10)], .015), ball((0, .80, 0), .035), k=.01, bone=b, mat='metal', rough=0)
    F = dict(rough=0, solid=False); t.lump('gold', cyl(C, .315, .03, .02, (90, 0, 0)), mat='metal', **F); t.lump('#FFF6DC', cyl((0, .30, .355), .272, .025, .012, (90, 0, 0)), rough=0); [t.lump('#C8604E' if i % 3 else '#3F6FC4', ball((.232 * math.sin(i * .5236), .30 + .232 * math.cos(i * .5236), .383), .019 if i % 3 else .028), **F) for i in range(12)]
    t.eye(.095, .335, .034, 1.3, bone='body'); t.smile(0, .215, .052, .022, .010, 'body', sing=.058); t.cheeks(.155, .265, .030, 'coral', 'body')
    m, h = t.bone('minute', (0, .30, .40)), t.bone('hour', (0, .30, .40)); t.lump('#2B3D73', cap((0, .30, .408), (0, .50, .408), .017, .011), ball((0, .30, .41), .026), k=.01, bone=m, rough=0); t.lump('#2B3D73', cap((0, .30, .398), (0, .435, .398), .022, .014), bone=h, rough=0)
    for x, y in ((0, -.30), (0, -.60)): t.lump('#FFD873', box((x, y, .335), (.075, .085, .02), .03), mat='light', **F)
    t.lump('#8A4B3A', box((0, -.88, .335), (.12, .13, .02), .03), **F); return t
def burst(a='#FF5E9C', b='#FFE27A'):
    """A firework that stands still: a flower of drops."""
    t = Toy('burst'); D = []; n = 46
    for i in range(n): y = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - y * y); q = i * 2.39996; D.append(np.array([r * math.cos(q), y, r * math.sin(q)]))
    t.lump(a, *[cap(tuple(d * .60), tuple(d * 1.02), .012, .052) for d in D], k=0, rough=0, mat='light'); t.lump(b, *[cap(tuple(d * .30), tuple(d * .56), .010, .036) for d in D[::2]], k=0, rough=0, mat='light'); t.lump('white', *[ball(tuple(d * 1.22), .026) for d in D[1::2]], k=0, rough=0, mat='light'); return t
def post(): t = Toy('post'); t.lump('#2B3D73', cap((0, -1, 0), (0, .55, 0), .035, .028), cone((0, -.94, 0), .12, .05, .07, .02), cyl((0, .56, 0), .10, .02, .01), k=.02, rough=0); t.lump('#FFE2A0', ell((0, .72, 0), (.105, .14, .105)), rough=0, mat='light'); t.lump('#F7FBFF', ell((0, .89, 0), (.15, .065, .15)), rough=.01); return t
PROPS = dict(bald=bald, tophat=tophat, rocket=rocket, tower=tower, post=post, koalah=lambda: partyhat_on(koala(), (.10, .66, .06), '#FFD23A', '#EE4F97', -12), lionh=lambda: partyhat_on(lion(), (-.14, .84, .10), '#3194F2', '#FFFFFF', 14), cath=lambda: partyhat_on(catface(), (.02, .64, .06), '#EE4F97', '#FFFFFF', -8), dogbare=dogface,
  house1=lambda: cottage('#FFD9A8', '#D9534F'), house2=lambda: cottage('#F6B8A8', '#3F7FC4'), house3=lambda: cottage('#BFE3D8', '#C8604E'), house4=lambda: cottage('#FFE9B8', '#8A5FC0'), burst1=lambda: burst('#FF5E9C', '#FFE27A'), burst2=lambda: burst('#FFC93A', '#FF7A4A'), burst3=lambda: burst('#4FD8E8', '#FFFFFF'), burst4=lambda: burst('#A98BFF', '#FF9DC2'))
