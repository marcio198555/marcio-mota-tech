"""Film stills for the cards of the menus (which style, flat or round): blender/venv/bin/python stills.py OUTDIR [name …] [k=1] [spp=128]
Real boards of the game (boards.json) as things one could hold, seen through a lens with depth; the living fox (tools/view/portrait.py) sits behind his.
Then stills_in.py puts them into game/assets/ui."""
import json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from film import *
import film
HERE = os.path.dirname(os.path.abspath(__file__)); BOARDS = json.load(open(os.path.join(HERE, 'boards.json')))
STEP = ((0, 1), (1, 0), (0, -1), (-1, 0))


def lens(focus, blur, eye):
    """Depth: what lies at `focus` is sharp; blur: the hole of the lens in units of the scene."""
    s = bpy.context.scene; c = s.camera.data; c.dof.use_dof = True; c.dof.focus_distance = (P(*focus) - P(*eye)).length; c.dof.aperture_fstop = max(.0001, c.lens / 1000 / max(1e-6, blur)); c.dof.aperture_blades = 0
def turn_corner(pts, r=.26, n=7):
    """A way with round corners."""
    Q = [Vector((*p, 0)) for p in pts]; out = [Q[0]]
    for a, b, c in zip(Q, Q[1:], Q[2:]):
        u, v = (a - b).normalized(), (c - b).normalized()
        if abs(u.dot(v)) > .99: out.append(b); continue
        p, q, o = b + u * r, b + v * r, b + (u + v) * r; t0 = math.atan2(p.y - o.y, p.x - o.x); d = (math.atan2(q.y - o.y, q.x - o.x) - t0 + math.pi) % (2 * math.pi) - math.pi; out += [o + Vector((math.cos(t0 + d * i / n), math.sin(t0 + d * i / n), 0)) * r for i in range(n + 1)]
    return [(p.x, p.y) for p in out + [Q[-1]]]
def pieces(B, paint, z=0., skip=()):
    """The arrows of a board, each a round wooden or stone thing half sunk into it. paint(i, arrow) → (shaft, feathers)."""
    w, h = B['w'], B['h']
    for i, a in enumerate(B['arrows']):
        if i in skip: continue
        C = [(c % w - (w - 1) / 2, (h - 1) / 2 - c // w) for c in a['cells']]; d = STEP[a['dir']]; body, vane = paint(i, a); e = (C[1][0] - C[0][0], C[1][1] - C[0][1]) if len(C) > 1 else d
        way = [(C[0][0] + e[0] * .02, C[0][1] + e[1] * .02)] + C[1:-1] + [(C[-1][0] + d[0] * .02, C[-1][1] + d[1] * .02)]; tube([(x, y, 0) for x, y in turn_corner(way, .20)], .185, body, (0, 0, z + .10), smooth=False, flat=.92)
        ang = -math.degrees(math.atan2(d[0], d[1])); puff(fillet([(0, .50), (.40, -.02), (.42, -.20), (.18, -.16), (-.18, -.16), (-.42, -.20), (-.40, -.02)], .10), .235, body, (C[-1][0] - d[0] * .02, C[-1][1] - d[1] * .02, z + .10), (0, 0, ang), res=.026, ridge=.1)
        at = -math.degrees(math.atan2(e[0], e[1])); puff(fillet([(0, .30), (.24, .06), (.36, -.46), (.10, -.24), (0, -.06), (-.10, -.24), (-.36, -.46), (-.24, .06)], .045), .15, vane, (C[0][0] - e[0] * .02, C[0][1] - e[1] * .02, z + .15), (0, 0, at), res=.024, ridge=.35)
def oak(w, h, z, c='#8A5530', dark='#4A2814', n=6, t=.55):
    """A board of planks, round at its edges."""
    p = (h + 1.1) / n
    for i in range(n): box((w + 1.1, p - .045, t), film.stuff('wood', c, dark=dark, along='x', scale=.32, gloss=.5, bump=.5), (0, (h + 1.1) / 2 - p * (i + .5), z - t / 2), r=.085)
def figure(key, x, y, z, tall, src=None, tilt=0):
    """A character as it stands in its portrait: a sheet with its picture, that also throws its shadow."""
    im = bpy.data.images.load(src or os.path.join(HERE, '..', '..', 'game', 'assets', 'pics', key + '.webp')); m = bpy.data.materials.new(key); m.use_nodes = True; t = m.node_tree; n = t.nodes; n.clear(); o = n.new('ShaderNodeOutputMaterial'); x_ = n.new('ShaderNodeMixShader'); tr = n.new('ShaderNodeBsdfTransparent'); em = n.new('ShaderNodeEmission'); ti = n.new('ShaderNodeTexImage'); ti.image = im; ti.interpolation = 'Cubic'
    t.links.new(ti.outputs['Color'], em.inputs['Color']); em.inputs['Strength'].default_value = 1.; t.links.new(ti.outputs['Alpha'], x_.inputs[0]); t.links.new(tr.outputs[0], x_.inputs[1]); t.links.new(em.outputs[0], x_.inputs[2]); t.links.new(x_.outputs[0], o.inputs[0])
    def f(b):
        uv = b.loops.layers.uv.new('u'); q = [b.verts.new((sx * tall / 2, 0, sy * tall)) for sx, sy in ((-1, 0), (1, 0), (1, 1), (-1, 1))]; fc = b.faces.new(q)
        for l, c in zip(fc.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = c
    return obj(bm_mesh(f), m, mat4((x, y, z), (tilt, 0, 0)), smooth=False)


CORAL, SKY, HONEY, MINT = ('#F2566A', '#C22A46'), ('#48AEEF', '#1C74C4'), ('#FFC23E', '#E68A0E'), ('#45C98D', '#1C8F5E')
def painted(i, a): c = (SKY, HONEY, CORAL, MINT)[a['dir']]; return stuff('enamel', c[0], deep=c[1], rough=.3, grain=.12), stuff('clay', {'#F2566A': '#FFD3D6', '#48AEEF': '#D9F1FF', '#FFC23E': '#FFF0C2', '#45C98D': '#D3F7E4'}[c[0]])
def stone(golden):
    ivory, blue, gold = stuff('clay', '#E6E1D6', rough=.32, bump=.04), stuff('clay', '#8493C4', rough=.34, bump=.04), stuff('gold')
    return lambda i, a: (gold, stuff('gold', '#FFE9A8')) if i in golden else ((blue, stuff('clay', '#D4DCF2')) if a['dir'] == 0 else (ivory, stuff('clay', '#FFFAEE')))
def slab(w, h, t=.6):
    m = stuff('stone', '#39404F', dark='#1B202C'); box((w + 1.2, h + 1.2, t), m, (0, 0, -t / 2), r=.09); tube([(x, y, .012) for x, y in rounded((w + .78) / 2, (h + .78) / 2, .34)], .026, stuff('gold'), smooth=False, closed=True)


def s_family(k, spp):
    """The fox behind his board, in the evening sun."""
    B = BOARDS[2]; w, h = B['w'], B['h']; look, eye = (0, 1.5, -3.2), (-1.5, 6.4, 11.6); studio(int(600 * k), int(800 * k), spp=spp, clear=True, eye=eye, look=look, span=10.8, key=.95, world=.62, rim=.8, warm='#FFE2B8')
    with put((0, 0, 0), (-90, 7, 0)): oak(w, h, 0); pieces(B, painted)
    figure('fox', .55, -1.15, -h / 2 - .9, 7.7, src=K.get('fox') or os.path.join(HERE, 'fox-tilt.webp')); lens((0, .2, -1.2), .40, eye); softbox((-9, 8, -7), (0, 0, -2), 4, 1500, '#FFC27A')
def s_pure(k, spp):
    """Slate, ivory and one arrow of gold, light from the side."""
    B = BOARDS[1]; w, h = B['w'], B['h']; look, eye = (.75, 0, -.9), (-2.3, 8.0, 7.6); studio(int(600 * k), int(800 * k), spp=spp, clear=True, eye=eye, look=look, span=8.6, key=.42, world=.30, rim=.9, warm='#FFF0D8', cool='#8FA8E8')
    with put((0, 0, 0), (-90, 14, 0)): slab(w, h); pieces(B, stone(GOLD.get('pure', {2})))
    lens((1.3, .2, -1.0), .5, eye); softbox((-8.5, 2.6, -3.5), (0, 0, 0), 2.4, 1000, '#FFE2B4')
def s_flat(k, spp, pure=False):
    B = BOARDS[1 if pure else 3]; w, h = B['w'], B['h']; look, eye = (0, 0, 0), (-1.2, 13.4, 6.6); studio(int(640 * k), int(600 * k), spp=spp, clear=True, eye=eye, look=look, span=6.4, key=.5 if pure else .95, world=.34 if pure else .62, warm='#FFE6BE')
    with put((0, 0, 0), (-90, 11, 0)): (slab(w, h) if pure else oak(w, h, 0)); pieces(B, stone(GOLD.get('flat', {2})) if pure else painted)
    lens((0, .2, 0), .5, eye); softbox((-9, 5, -4), (0, 0, 0), 4, 1000 if pure else 1100, '#FFD39A')
def s_flatpure(k, spp): s_flat(k, spp, True)
GOLD = {}
STILLS = dict(family=s_family, pure=s_pure, flat=s_flat, flatpure=s_flatpure)
if __name__ == '__main__':
    A = sys.argv[1:]; OUT = A[0]; K = dict(a.split('=') for a in A[1:] if '=' in a); names = [a for a in A[1:] if '=' not in a] or list(STILLS)
    for n in names: t = time.time(); STILLS[n](float(K.get('k', 1)), int(K.get('spp', 128))); film.MATS.clear() if False else None; shoot(os.path.join(OUT, n + '.png')); print(n, round(time.time() - t, 1), 's', flush=True)
