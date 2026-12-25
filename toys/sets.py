"""Set kit for the worlds: sky with glow and stars, camera flight, instances, actors, lamps with a halo.
Blender axes: x right, y away from the camera, z up. A toy looks towards -y (to the camera) and p is the point where it stands."""
import bpy, math, os, random, numpy as np
from mathutils import Quaternion
import studio as S, anim as A
from toykit import *
FPS, Q = 30, float(os.environ.get('Q', 1)); FINE = 1 if Q > .6 else 1.5; CAST, RAW, ME = {}, {}, {}
for m in ('t_one', 't_ani', 't_food', 't_rest', 't_things', 't_fox', 't_sea'): CAST.update(__import__(m).TOYS)
def mix(a, b, t): t = np.clip(t, 0, 1); t = t[..., None] if np.ndim(t) else t; return np.asarray(a) * (1 - t) + np.asarray(b) * t
def step(a, b, x): x = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); x = x * x * (3 - 2 * x); return x if np.ndim(x) else float(x)
def sky(stops, power=.9, glow=(), stars=0, light=None):
    """stops = [(sine of the height, colour)]; glow = [(direction, colour, tightness, strength)]; stars = cells per radian (0: none);
    light = (top, low, power): what the sky gives as light, when that shall differ from the picture."""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; N, K = t.nodes.new, t.links.new; tc, sp = N('ShaderNodeTexCoord'), N('ShaderNodeSeparateXYZ'); K(tc.outputs['Generated'], sp.inputs[0])
    def ramp(st, ip='LINEAR'):
        m, r = N('ShaderNodeMapRange'), N('ShaderNodeValToRGB'); m.inputs[1].default_value = -.25; K(sp.outputs['Z'], m.inputs[0]); K(m.outputs[0], r.inputs[0]); e = r.color_ramp; e.interpolation = ip; pos = [(z + .25) / 1.25 for z, _ in st]; e.elements[0].position, e.elements[1].position = pos[0], pos[-1]; e.elements[0].color, e.elements[1].color = (*S.lin(st[0][1]), 1), (*S.lin(st[-1][1]), 1)
        for p, (_, c) in zip(pos[1:-1], st[1:-1]): e.elements.new(p).color = (*S.lin(c), 1)
        return r.outputs[0]
    def math_(op, a, b=None, clamp=False):
        n = N('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, x in enumerate((a, b)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: K(x, n.inputs[i])
        return n.outputs[0]
    def plus(c, col, f):
        n = N('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = 'ADD'; n.clamp_factor = False; K(f, n.inputs[0]); K(c, n.inputs[6])
        if isinstance(col, str): n.inputs[7].default_value = (*S.lin(col), 1)
        else: K(col, n.inputs[7])
        return n.outputs[2]
    c = ramp(stops)
    for d, col, tight, k in glow:
        n = N('ShaderNodeVectorMath'); n.operation = 'DOT_PRODUCT'; d = np.array(d, float); n.inputs[1].default_value = d / np.linalg.norm(d); K(tc.outputs['Generated'], n.inputs[0]); c = plus(c, col, math_('MULTIPLY', math_('POWER', math_('MAXIMUM', n.outputs['Value'], 0), tight), k))
    if stars:
        v = N('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = stars; K(tc.outputs['Generated'], v.inputs['Vector']); s3 = N('ShaderNodeSeparateColor'); K(v.outputs['Color'], s3.inputs[0]); big = math_('POWER', s3.outputs[0], 3)
        f = math_('SUBTRACT', 1, math_('DIVIDE', v.outputs['Distance'], math_('ADD', .035, math_('MULTIPLY', big, .075))), True); f = math_('MULTIPLY', math_('MULTIPLY', f, 2.2), math_('GREATER_THAN', s3.outputs[1], .45)); c = plus(c, '#FFF6DA', math_('MULTIPLY', f, math_('MULTIPLY', math_('SUBTRACT', sp.outputs['Z'], .02), 2.4, True)))
    b = t.nodes['Background']; K(c, b.inputs[0]); b.inputs[1].default_value = power
    if light:
        b2, mx, lp = N('ShaderNodeBackground'), N('ShaderNodeMixShader'), N('ShaderNodeLightPath'); K(ramp([(-.25, light[1]), (0, light[1]), (.8, light[0]), (1, light[0])]), b2.inputs[0]); b2.inputs[1].default_value = light[2]
        K(math_('MAXIMUM', lp.outputs['Is Camera Ray'], lp.outputs['Is Glossy Ray']), mx.inputs[0]); K(b2.outputs[0], mx.inputs[1]); K(b.outputs[0], mx.inputs[2]); K(mx.outputs[0], t.nodes['World Output'].inputs[0])
    w.cycles.sampling_method = 'MANUAL'; w.cycles.sample_map_resolution = 256; return w
def sun(yaw, height, power, color, soft=.1):
    """Sunlight from yaw (degrees, 0 = from behind the camera, 90 = from the right, 180 = towards the camera) and height."""
    d = bpy.data.lights.new('sun', 'SUN'); d.energy, d.angle, d.color = power, soft, S.lin(color); o = bpy.data.objects.new('sun', d); bpy.context.collection.objects.link(o); o.rotation_euler = (math.radians(90 - height), 0, math.radians(yaw)); return o
def flight(keys, t):
    """keys = [(time, place, look at, focus distance)]: a smooth way through all of them that stops at the last but one."""
    k = [q[0] for q in keys]; n = len(k); P = [np.array([*q[1], *q[2], q[3]], float) for q in keys]; i = max(1, min(n - 1, next((j for j, a in enumerate(k) if a > t), n - 1))); h = k[i] - k[i - 1]; u = min(max((t - k[i - 1]) / h, 0), 1)
    tan = lambda j: np.zeros(7) if j >= n - 2 else (P[1] - P[0]) / (k[1] - k[0]) if j == 0 else (P[j + 1] - P[j - 1]) / (k[j + 1] - k[j - 1])
    return (2 * u ** 3 - 3 * u * u + 1) * P[i - 1] + (u ** 3 - 2 * u * u + u) * h * tan(i - 1) + (3 * u * u - 2 * u ** 3) * P[i] + (u ** 3 - u * u) * h * tan(i)
def fly(cam, keys, t, bank=.5, follow=None):
    """Puts the camera on its way; it leans into the curves like a bird (bank: degrees per unit of sideways pull).
    follow = (point, 0..1): how much it looks at that point instead."""
    p = flight(keys, t)
    if follow: p[3:6] += (np.array(follow[0], float) - p[3:6]) * follow[1]; p[6] += (np.linalg.norm(p[3:6] - p[:3]) - p[6]) * follow[1]
    cam.location = p[:3]; S.aim(cam, p[3:6]); cam.data.dof.focus_distance = max(.2, p[6]); d = .07; a = (flight(keys, t + d) - 2 * p + flight(keys, max(0, t - d)))[:3] / d / d if t > d else np.zeros(3)
    f = p[3:6] - p[:3]; r = np.array([f[1], -f[0], 0]) / (math.hypot(f[0], f[1]) + 1e-9); roll = max(-11, min(11, bank * float(a @ r))) * A.ease((keys[-2][0] - .1 - t) / .6); q = cam.rotation_euler.to_quaternion() @ Quaternion((0, 0, 1), math.radians(-roll)); cam.rotation_euler = q.to_euler(); return p
def raw(src, h=None):
    if src not in RAW: RAW[src] = CAST[src]().mesh(h=(h or .016) * FINE)
    return RAW[src]
def put(src, p, s=1, rot=(0, 0, 0), h=None, own=False, bump=.3):
    """One more copy of a prop (they share one mesh). rot in degrees; p is the middle of the prop."""
    if own or src not in ME: o = S.add(raw(src, h), src, bump); ME.setdefault(src, o.data)
    else: o = bpy.data.objects.new(src, ME[src]); bpy.context.collection.objects.link(o)
    o.location = p; o.scale = (s, s, s) if np.isscalar(s) else s; o.rotation_euler = [math.radians(a) for a in rot]; return o
class Act:
    """A toy that plays: a = Act('fox', .5); a.set((x, y, z), yaw=20, sing=1, bones=dict(tail=(0, 20, 0)))"""
    def __init__(s, src, size, h=None): s.r, s.q = raw(src, h), size; s.o = S.add(s.r, src); s.o.scale = (size,) * 3
    def set(s, p, yaw=0, bones={}, sing=0, blink=0, squash=1, lean=0, twist=0, pitch=0, roll=0):
        v, _ = pose(s.r, face(sing, blink, bones), squash, lean, twist); S.move(s.o, v); s.o.location = (p[0], p[1], p[2] + s.q); s.o.rotation_euler = (math.radians(pitch), math.radians(roll), math.radians(yaw)); s.o.hide_render = False
    def hide(s): s.o.hide_render = True
    def at(s, x, y, z):
        """Where the point x, y, z of the toy (its own axes) is in the world now."""
        from mathutils import Vector; return np.array(s.o.rotation_euler.to_matrix() @ Vector((x * s.q, -z * s.q, y * s.q))) + np.array(s.o.location)
def lamp(p, power, color='#FFC46B', r=.08):
    d = bpy.data.lights.new('lamp', 'POINT'); d.energy, d.color, d.shadow_soft_size = power, S.lin(color), r; o = bpy.data.objects.new('lamp', d); bpy.context.collection.objects.link(o); o.location = p; return o
def halo(p, size, color='#FFC46B', k=.8, cam=None):
    """A soft glow around a lamp: a disc that always looks at the camera and only adds light."""
    m = bpy.data.materials.new('halo'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, K = t.nodes.new, t.links.new; tc, ln, mp, pw, em, tr, ad, ou = [N('ShaderNode' + x) for x in ('TexCoord', 'VectorMath', 'MapRange', 'Math', 'Emission', 'BsdfTransparent', 'AddShader', 'OutputMaterial')]
    ln.operation = 'LENGTH'; K(tc.outputs['Object'], ln.inputs[0]); mp.inputs[1].default_value, mp.inputs[2].default_value, mp.inputs[3].default_value, mp.inputs[4].default_value = 0, 1, 1, 0; K(ln.outputs['Value'], mp.inputs[0]); pw.operation = 'POWER'; pw.inputs[1].default_value = 3; K(mp.outputs[0], pw.inputs[0]); ml = N('ShaderNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = k; K(pw.outputs[0], ml.inputs[0]); em.inputs[0].default_value = (*S.lin(color), 1); K(ml.outputs[0], em.inputs[1]); K(em.outputs[0], ad.inputs[0]); K(tr.outputs[0], ad.inputs[1]); K(ad.outputs[0], ou.inputs[0])
    me = bpy.data.meshes.new('halo'); me.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)]); me.materials.append(m); o = bpy.data.objects.new('halo', me); bpy.context.collection.objects.link(o); o.location = p; o.scale = (size,) * 3; o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    c = o.constraints.new('COPY_ROTATION'); c.target = cam or bpy.context.scene.camera; return o
def shine(o, k):
    """Gives an object some light of its own (its colours times k): clouds, lamps, windows."""
    for i, m in enumerate(o.data.materials):
        key = f'{m.name}+{k}'; q = bpy.data.materials.get(key)
        if not q: q = m.copy(); q.name = key; n = q.node_tree.nodes; b = n['Principled BSDF']; a = next(x for x in n if x.type == 'VERTEX_COLOR'); q.node_tree.links.new(a.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = k
        o.data.materials[i] = q
    return o
_depth = S.depth
def depth(*a, **k):                                    # halos are light, not things: they stay out of the depth picture
    h = [o for o in bpy.context.scene.objects if o.name.startswith('halo') and not o.hide_render]; [setattr(o, 'hide_render', True) for o in h]; _depth(*a, **k); [setattr(o, 'hide_render', False) for o in h]
S.depth = depth
def spot(key, u, v, d, lens=50):
    """The place that appears at u (0 left, 1 right), v (0 top, 1 bottom) of the picture taken at this key, d in front of the camera. Returns a point."""
    p, l = np.array(key[1], float), np.array(key[2], float); f = (l - p) / np.linalg.norm(l - p); r = np.cross(f, (0, 0, 1)); r /= np.linalg.norm(r); w = 20.25 / 2 / lens; return tuple(p + d * (f + r * (2 * u - 1) * w + np.cross(r, f) * (1 - 2 * v) * 2 * w))
def ground(key, u, v, z=0, lens=50):
    """The place on level z that appears at u, v of the picture taken at this key (v must lie below the horizon)."""
    p = np.array(key[1], float); q = np.array(spot(key, u, v, 1, lens)) - p; return tuple(p + q * (z - p[2]) / q[2])
def project(key, q, lens=50):
    """Where the point q appears in the picture taken at this key: u, v and its distance."""
    p, l = np.array(key[1], float), np.array(key[2], float); f = (l - p) / np.linalg.norm(l - p); r = np.cross(f, (0, 0, 1)); r /= np.linalg.norm(r); w = 20.25 / 2 / lens; q = np.array(q, float) - p; d = float(q @ f); return .5 + float(q @ r) / d / w / 2, .5 - float(q @ np.cross(r, f)) / d / w / 4, d
def ahead(keys, t, u, v, d, lens=50):
    """The place that appears at u, v, d in front of the camera at the moment t of the flight."""
    p = flight(keys, t); return spot((0, p[:3], p[3:6]), u, v, d, lens)
def bar(p, size, color, rot=(0, 0, 0), bevel=.02, kind='clay', name='bar'):
    """A plank or block with soft edges: size = whole width, depth, height."""
    import bmesh; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', v.co * 1) for v in bm.verts]
    for v in bm.verts: v.co.x *= size[0]; v.co.y *= size[1]; v.co.z *= size[2]
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * .45), segments=3, profile=.5, affect='EDGES'); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(S.clay(kind)); c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.tile([*lin(color), 1], (len(me.vertices), 1)).astype('f4').ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = p; o.rotation_euler = [math.radians(a) for a in rot]; me.set_sharp_from_angle(angle=.6) if hasattr(me, 'set_sharp_from_angle') else None; return o
def wood(o, along=(9, .6, 9), k=.22):
    """Gives an object a fine grain; along = how dense the lines are per axis."""
    key = f'wood{along}{k}'; m = bpy.data.materials.get(key)
    if not m:
        m = S.clay('clay').copy(); m.name = key; t = m.node_tree; cheap(m); N, K = t.nodes.new, t.links.new; b = t.nodes['Principled BSDF']; col = next(x for x in t.nodes if x.type == 'VERTEX_COLOR'); tc, mp, ns, mr, mx, rnd = [N('ShaderNode' + x) for x in ('TexCoord', 'Mapping', 'TexNoise', 'MapRange', 'Mix', 'ObjectInfo')]; mp.inputs['Scale'].default_value = along; K(tc.outputs['Object'], mp.inputs[0]); K(rnd.outputs['Random'], mp.inputs['Location']); K(mp.outputs[0], ns.inputs['Vector']); ns.inputs['Scale'].default_value = 1.6; ns.inputs['Detail'].default_value = 4; ns.inputs['Distortion'].default_value = .6
        mr.inputs[1].default_value, mr.inputs[2].default_value = .35, .65; mr.inputs[3].default_value, mr.inputs[4].default_value = 1 - k, 1 + k * .5; K(ns.outputs[0], mr.inputs[0]); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.clamp_result = False; K(col.outputs[0], mx.inputs[6]); K(mr.outputs[0], mx.inputs[7]); K(mx.outputs[2], b.inputs['Base Color'])
    o.data.materials[0] = m; return o
def track(keys, t):
    """keys = [(time, (x, y, z, ...))]: a smooth way through points, for toys that fly."""
    k = [q[0] for q in keys]; P = [np.array(q[1], float) for q in keys]; n = len(k); i = max(1, min(n - 1, next((j for j, a in enumerate(k) if a > t), n - 1))); h = k[i] - k[i - 1]; u = min(max((t - k[i - 1]) / h, 0), 1); tan = lambda j: (P[min(j + 1, n - 1)] - P[max(j - 1, 0)]) / (k[min(j + 1, n - 1)] - k[max(j - 1, 0)])
    return (2 * u ** 3 - 3 * u * u + 1) * P[i - 1] + (u ** 3 - 2 * u * u + u) * h * tan(i - 1) + (3 * u * u - 2 * u ** 3) * P[i] + (u ** 3 - u * u) * h * tan(i)
class Drops:
    """Drops that fly up from a point at a moment and fall down again."""
    def __init__(s, src, n, p, t0, size=.04, up=2.4, wide=.8, fall=6, seed=1, floor=0):
        r = random.Random(seed); s.p, s.t0, s.g, s.f, s.L = p, t0, fall, floor, []
        for i in range(n): a = r.uniform(0, 6.283); w = wide * r.uniform(.15, 1); s.L.append((put(src, (0, 0, -9), size, h=.06), math.cos(a) * w, math.sin(a) * w, up * r.uniform(.45, 1.1), size * r.uniform(.5, 1.25)))
    def set(s, t):
        w = t - s.t0
        for o, x, y, z, q in s.L: h = s.p[2] + z * w - s.g * w * w / 2; ok = w > 0 and h > s.f; o.hide_render = not ok; o.location = (s.p[0] + x * w, s.p[1] + y * w, h); o.scale = (q,) * 3
def cheap(m, rough=.62):
    """Takes the costly parts out of a material: for walls, tables, big ground."""
    I = m.node_tree.nodes['Principled BSDF'].inputs; I['Subsurface Weight'].default_value = 0; I['Coat Weight'].default_value = 0; I['Roughness'].default_value = rough; return m
def matt(o, rough=.62):
    for i, m in enumerate(o.data.materials):
        if '-matt' in m.name: continue
        key = f'{m.name}-matt{rough}'; q = bpy.data.materials.get(key)
        if not q: q = m.copy(); q.name = key; cheap(q, rough)
        o.data.materials[i] = q
    return o
def beam(a, b, wa, wb, color='#FFF3B0', k=.14):
    """A soft ray of light from a to b (widths wa, wb) that only adds light; it faces the camera at -y."""
    m = bpy.data.materials.new('halo'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, K = t.nodes.new, t.links.new; uv, sp, em, tr, ad, ou = [N('ShaderNode' + x) for x in ('UVMap', 'SeparateXYZ', 'Emission', 'BsdfTransparent', 'AddShader', 'OutputMaterial')]; K(uv.outputs[0], sp.inputs[0])
    def mt(op, x, y): n = N('ShaderNodeMath'); n.operation = op; [K(q, n.inputs[i]) if hasattr(q, 'node') else setattr(n.inputs[i], 'default_value', q) for i, q in enumerate((x, y))]; return n.outputs[0]
    u, v = sp.outputs[0], sp.outputs[1]; side = mt('POWER', mt('MULTIPLY', mt('MULTIPLY', u, mt('SUBTRACT', 1, u)), 4), 1.5); along = mt('MULTIPLY', mt('MINIMUM', mt('MULTIPLY', v, 4), 1), mt('POWER', mt('SUBTRACT', 1, v), .8)); K(mt('MULTIPLY', mt('MULTIPLY', side, along), k), em.inputs[1]); em.inputs[0].default_value = (*S.lin(color), 1); K(em.outputs[0], ad.inputs[0]); K(tr.outputs[0], ad.inputs[1]); K(ad.outputs[0], ou.inputs[0])
    a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); s = np.cross(d, (0, 1, 0)); s /= np.linalg.norm(s); me = bpy.data.meshes.new('halo'); me.from_pydata([tuple(a - s * wa / 2), tuple(a + s * wa / 2), tuple(b + s * wb / 2), tuple(b - s * wb / 2)], [], [(0, 1, 2, 3)]); L = me.uv_layers.new(name='UVMap'); [setattr(L.data[i], 'uv', q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; me.materials.append(m)
    o = bpy.data.objects.new('halo', me); bpy.context.collection.objects.link(o); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False; return o
def blend(a, b, t):
    """Colour between two colours, as '#rrggbb' (for props that fade into the haze)."""
    a, b = PAL.get(a, a), PAL.get(b, b); return '#' + ''.join(f'{round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t):02X}' for i in (1, 3, 5))
def dotmesh(c, mat='clay', flat=1): t = Toy('dot'); t.lump(c, ell((0, 0, 0), (1, flat, 1)), rough=0, mat=mat); return t
def plain(*names, rough=.6):
    """All copies of these props get the cheap material (for things that stand in the background or in great number)."""
    for n in names: n in ME and matt(type('o', (), dict(data=ME[n]))(), rough)
def cable(pts, r, color, sides=7):
    """A thin round line through points (Blender axes): strings of lights, ropes, wires. r may be a list (one radius per point): branches."""
    P = np.array(pts, float); r = np.asarray(r, float); r = r[:, None, None] if r.ndim else r; T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; u = np.cross(T, (0, 0, 1.0)); u[np.linalg.norm(u, axis=1) < 1e-6] = (1, 0, 0); u /= np.linalg.norm(u, axis=1)[:, None]; w = np.cross(T, u); a = np.arange(sides) * 2 * math.pi / sides; V = (P[:, None] + r * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None])).reshape(-1, 3); n = len(P)
    F = [(i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j) for i in range(n - 1) for j in range(sides)]; me = bpy.data.meshes.new('cable'); me.from_pydata([tuple(v) for v in V], [], F); me.materials.append(S.clay('clay')); c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.tile([*lin(color), 1], (len(V), 1)).astype('f4').ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); o = bpy.data.objects.new('cable', me); bpy.context.collection.objects.link(o); return o
def swag(a, b, sag, n=40): return [tuple(np.array(a) + (np.array(b) - np.array(a)) * u - np.array([0, 0, 4 * sag * u * (1 - u)])) for u in np.linspace(0, 1, n)]
def glow_mat(name, color, k=2.4, off='#6A5C94'):
    """Tube of a neon sign: glows with strength k * power (see power())."""
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF'].inputs; b['Base Color'].default_value = (*S.lin(blend(color, off, .5)), 1); b['Roughness'].default_value = .3; b['Emission Color'].default_value = (*S.lin(color), 1); b['Emission Strength'].default_value = k; m['k'] = k; return m
def tower_mat(name, wall, cols, nx=2.2, nz=1.7, k=1.6, lit=.55):
    """House wall with rows of windows, some of them lit; colours cols (three)."""
    m = S.clay('clay').copy(); m.name = name; cheap(m, .5); t = m.node_tree; N, K = t.nodes.new, t.links.new; b = t.nodes['Principled BSDF']; tc, sp, ge, sn, oi = [N('ShaderNode' + x) for x in ('TexCoord', 'SeparateXYZ', 'NewGeometry', 'SeparateXYZ', 'ObjectInfo')]; K(tc.outputs['Object'], sp.inputs[0]); K(ge.outputs['True Normal'], sn.inputs[0])
    def f(op, *a, clamp=False):
        n = N('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp; [K(x, n.inputs[i]) if hasattr(x, 'node') else setattr(n.inputs[i], 'default_value', x) for i, x in enumerate(a)]; return n.outputs[0]
    u, v = f('MULTIPLY', f('ADD', f('ADD', sp.outputs[0], sp.outputs[1]), 50), nx), f('MULTIPLY', f('ADD', sp.outputs[2], 50), nz); inn = lambda x, a, c: f('MULTIPLY', f('GREATER_THAN', f('FRACT', x), a), f('LESS_THAN', f('FRACT', x), c)); mask = f('MULTIPLY', f('MULTIPLY', inn(u, .24, .76), inn(v, .22, .78)), f('LESS_THAN', f('ABSOLUTE', sn.outputs[2]), .5))
    wn, cx, cm = N('ShaderNodeTexWhiteNoise'), N('ShaderNodeCombineXYZ'), N('ShaderNodeValToRGB'); K(f('FLOOR', u), cx.inputs[0]); K(f('FLOOR', v), cx.inputs[1]); K(f('MULTIPLY', oi.outputs['Random'], 97), cx.inputs[2]); K(cx.outputs[0], wn.inputs[0]); e = cm.color_ramp; e.interpolation = 'CONSTANT'; e.elements[0].color, e.elements[1].color = (*S.lin(cols[0]), 1), (*S.lin(cols[1]), 1); e.elements[0].position, e.elements[1].position = 0, .5 * lit + 0; q = e.elements.new(.85 * lit); q.color = (*S.lin(cols[2]), 1); K(wn.outputs['Value'], cm.inputs[0])
    on_ = f('MULTIPLY', mask, f('LESS_THAN', wn.outputs['Value'], lit)); mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; K(mask, mx.inputs[0]); mx.inputs[6].default_value = (*S.lin(wall), 1); mx.inputs[7].default_value = (*S.lin(blend(wall, '#1A1040', .55)), 1); K(mx.outputs[2], b.inputs['Base Color']); K(cm.outputs[0], b.inputs['Emission Color']); p = N('ShaderNodeValue'); p.name = 'power'; p.outputs[0].default_value = k; m['k'] = k; K(f('MULTIPLY', on_, p.outputs[0]), b.inputs['Emission Strength']); return m
def power(m, x):
    """Turns the light of a glow_mat, a tower_mat or a halo up and down (x = 1 is normal)."""
    n = m.node_tree.nodes
    if 'power' in n: n['power'].outputs[0].default_value = m['k'] * x
    elif 'Principled BSDF' in n: n['Principled BSDF'].inputs['Emission Strength'].default_value = m['k'] * x
    else: q = next(a for a in n if a.type == 'MATH' and a.operation == 'MULTIPLY'); m['k'] = m.get('k', q.inputs[1].default_value); q.inputs[1].default_value = m['k'] * x
SHAPES = dict(heart=[[(.98 * math.sin(a) ** 3, .80 * math.cos(a) - .32 * math.cos(2 * a) - .13 * math.cos(3 * a) - .06 * math.cos(4 * a) + .08) for a in np.linspace(0, 2 * math.pi, 44)]], star=[[((1 if i % 2 == 0 else .46) * math.sin(i * math.pi / 5), (1 if i % 2 == 0 else .46) * math.cos(i * math.pi / 5)) for i in range(11)]],
  donut=[[(.95 * math.sin(a), .95 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 40)], [(.34 * math.sin(a), .34 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 24)]] + [[(.62 * math.sin(a), .62 * math.cos(a)), (.62 * math.sin(a) + .14 * math.cos(3 * a), .62 * math.cos(a) + .14 * math.sin(3 * a))] for a in np.arange(7) * .9], bolt=[[(.15, 1), (-.45, .05), (-.02, .05), (-.22, -1), (.50, .22), (.06, .22), (.15, 1)]], arrow=[[(-.95, .28), (.12, .28), (.12, .72), (.98, 0), (.12, -.72), (.12, -.28), (-.95, -.28), (-.95, .28)]],
  cup=[[(-.72, .42), (-.62, -.72), (.36, -.72), (.46, .42), (-.72, .42)], [(.44, .22), (.86, .18), (.80, -.36), (.39, -.36)], [(-.36, .62), (-.24, .80), (-.42, .98)], [(.02, .62), (.14, .80), (-.04, .98)]], cat=[[(-.80, -.10), (-.74, .92), (-.32, .50), (.32, .50), (.74, .92), (.80, -.10), (.52, -.66), (0, -.82), (-.52, -.66), (-.80, -.10)], [(-.40, .05), (-.24, .13), (-.10, .05)], [(.10, .05), (.24, .13), (.40, .05)], [(-.14, -.34), (0, -.46), (.14, -.34)]],
  moon=[[(.75 * math.cos(a) - .05, .95 * math.sin(a)) for a in np.linspace(.95, 5.33, 30)] + [(.42 * math.cos(a) + .34, .78 * math.sin(a)) for a in np.linspace(4.75, 1.55, 20)]], note=[[(-.16 + .28 * math.cos(a), -.66 + .22 * math.sin(a)) for a in np.linspace(0, 6.283, 20)] + [(.12, -.60), (.12, .92), (.70, .62), (.70, .28)]])
def neon(kind, p, size, color, yaw=0, k=2.4, r=.032, tag='', halo_=.34):
    """A neon sign: one of SHAPES drawn with glowing tubes. Returns its materials (for power())."""
    m = glow_mat(f'neon{color}{tag}', color, k); a = math.radians(yaw); c, s = math.cos(a), math.sin(a)
    for st in SHAPES[kind]: o = cable([(p[0] + size * x * c, p[1] + size * x * s, p[2] + size * y) for x, y in st], r * size / .4 * .5 + .008, color); o.data.materials[0] = m; o.name = 'neon'
    M = [m]
    if halo_: h = halo((p[0], p[1] + .03, p[2]), size * 2.0, color, halo_); M.append(h.data.materials[0])
    return M
def limb(pts, r0, r1, color='#7A4B3E', n=9, sides=10):
    """A branch: a smooth way through points that gets thinner. Returns its points."""
    P = np.array(curve([(*q, 0) for q in pts], n))[:, :3]; cable(P, np.linspace(r0, r1, len(P)), color, sides); return P
def span(cx, cy, half_, h, depth=.9, color='#E8453C', rail='#F2604F', planks=17):
    """An arched bridge from left to right."""
    f = lambda x: h * (1 - (x / half_) ** 2); X = np.linspace(-half_, half_, planks)
    for x in X: bar((cx + x, cy, .06 + f(x)), (2 * half_ / planks * 1.12, depth, .075), color if int((x + half_) * 9) % 2 else blend(color, '#A82A30', .22), (0, math.degrees(math.atan(2 * h * x / half_ ** 2)), 0), .018)
    XX = np.linspace(-half_ * 1.02, half_ * 1.02, 40)
    for s in (1, -1):
        for z, q in ((.44, .040), (.25, .022)): cable([(cx + x, cy + s * depth * .46, .10 + f(x) + z) for x in XX], q, rail)
        for x in np.linspace(-half_, half_, 6): bar((cx + x, cy + s * depth * .46, .30 + f(x)), (.075, .075, .56), rail, bevel=.02); put('knob', (cx + x, cy + s * depth * .46, .62 + f(x)), .062, h=.12)
CAST['knob'] = lambda: dotmesh('#FFD45A', 'gloss')
def mist(y, color, k=.3, low=-6, top=12, p=1.5, x=90):
    """Fog at one distance: a sheet across the picture, thick below (k), clear above. Everything behind it fades into the colour."""
    m = bpy.data.materials.new('halo'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, K = t.nodes.new, t.links.new; uv, sp, a, b, em, tr, mx, ou = [N('ShaderNode' + q) for q in ('UVMap', 'SeparateXYZ', 'Math', 'Math', 'Emission', 'BsdfTransparent', 'MixShader', 'OutputMaterial')]; a.operation, b.operation = 'POWER', 'MULTIPLY'; a.inputs[1].default_value, b.inputs[1].default_value = p, k; K(uv.outputs[0], sp.inputs[0]); K(sp.outputs[1], a.inputs[0]); K(a.outputs[0], b.inputs[0]); K(b.outputs[0], mx.inputs[0]); em.inputs[0].default_value = (*S.lin(color), 1); K(tr.outputs[0], mx.inputs[1]); K(em.outputs[0], mx.inputs[2]); K(mx.outputs[0], ou.inputs[0])
    me = bpy.data.meshes.new('halo'); me.from_pydata([(-x, y, low), (x, y, low), (x, y, top), (-x, y, top)], [], [(0, 1, 2, 3)]); L = me.uv_layers.new(name='UVMap'); [setattr(L.data[i], 'uv', q) for i, q in enumerate(((0, 1), (1, 1), (1, 0), (0, 0)))]; me.materials.append(m); o = bpy.data.objects.new('halo', me); bpy.context.collection.objects.link(o); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False; return o
def ripples(n=256, cells=30, seed=2, w=.050):
    """A picture of water light (a net of bright lines) that repeats without a seam."""
    im = bpy.data.images.get('ripples')
    if im: return im
    r = np.random.RandomState(seed); P = r.rand(cells, 2); g = (np.arange(n) + .5) / n; X, Y = np.meshgrid(g, g); T = 2 * np.pi; U, V = X + .018 * np.sin(T * (2 * Y + X)) + .010 * np.sin(T * 5 * Y), Y + .018 * np.sin(T * (2 * X - Y)) + .010 * np.sin(T * 4 * X); a = np.full((n, n), 9.); b = a.copy()
    for px, py in P: dx, dy = np.abs((U - px) % 1), np.abs((V - py) % 1); d = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)); b = np.where(d < a, a, np.minimum(b, d)); a = np.minimum(a, d)
    h = np.exp(-(b - a) / w); im = bpy.data.images.new('ripples', n, n); im.colorspace_settings.name = 'Non-Color'; im.pixels = np.stack([h, h, h, h * 0 + 1], -1).ravel().astype('f4').tolist(); return im
def _water(t, rep, op='MULTIPLY', p=.55):
    """Two ripple pictures that drift over each other: gives (value socket, function that sets the time)."""
    N, K = t.nodes.new, t.links.new; tc = N('ShaderNodeTexCoord'); M = []
    for a in (0, .9):
        mp, tx = N('ShaderNodeMapping'), N('ShaderNodeTexImage'); tx.image = ripples(); mp.inputs['Scale'].default_value = (rep, rep, 1); mp.inputs['Rotation'].default_value = (0, 0, a); K(tc.outputs['Object'], mp.inputs[0]); K(mp.outputs[0], tx.inputs[0]); M.append((mp, tx))
    mn = N('ShaderNodeMath'); mn.operation = op; ad = N('ShaderNodeMath'); ad.operation = 'POWER'; ad.inputs[1].default_value = p; K(M[0][1].outputs[0], mn.inputs[0]); K(M[1][1].outputs[0], mn.inputs[1]); K(mn.outputs[0], ad.inputs[0])
    def at_(s): M[0][0].inputs['Location'].default_value = (.045 * s, .031 * s, 0); M[1][0].inputs['Location'].default_value = (-.038 * s + .3, .042 * s, 0)
    return ad.outputs[0], at_
def caustics(z=6, size=60, rep=.34, lo=.34):
    """Moving water light on everything below height z (only shadow rays see the sheet). Returns a function that sets the time."""
    m = bpy.data.materials.new('halo'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, K = t.nodes.new, t.links.new; v, f = _water(t, rep, 'ADD', 2.6); r, tr, ou = N('ShaderNodeMapRange'), N('ShaderNodeBsdfTransparent'), N('ShaderNodeOutputMaterial'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = .10, 1.7, lo, 1; K(v, r.inputs[0]); K(r.outputs[0], tr.inputs[0]); K(tr.outputs[0], ou.inputs[0])
    me = bpy.data.meshes.new('halo'); me.from_pydata([(-size, -size, 0), (size, -size, 0), (size, size, 0), (-size, size, 0)], [], [(0, 1, 2, 3)]); me.materials.append(m); o = bpy.data.objects.new('halo', me); bpy.context.collection.objects.link(o); o.location = (0, 0, z); o.visible_camera = o.visible_diffuse = o.visible_glossy = False; return f
def bubblemesh(name='bubble', color='#E9FFFF', k=1.0):
    """Air bubble: clear in the middle, bright at the rim, a light on top."""
    CAST[name] = lambda: dotmesh('#FFFFFF'); o = put(name, (0, 0, -99), .01, h=.09); m = bpy.data.materials.new('airbubble'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, K = t.nodes.new, t.links.new; lw, pw, ge, dt, st, mxx, em, tr, mx, ou = [N('ShaderNode' + q) for q in ('LayerWeight', 'Math', 'NewGeometry', 'VectorMath', 'MapRange', 'Math', 'Emission', 'BsdfTransparent', 'MixShader', 'OutputMaterial')]
    lw.inputs[0].default_value = .5; pw.operation = 'POWER'; pw.inputs[1].default_value = 2.6; K(lw.outputs['Facing'], pw.inputs[0]); dt.operation = 'DOT_PRODUCT'; dt.inputs[1].default_value = (-.45, -.62, .64); K(ge.outputs['Normal'], dt.inputs[0]); st.inputs[1].default_value, st.inputs[2].default_value = .93, .955; K(dt.outputs['Value'], st.inputs[0]); mxx.operation = 'MAXIMUM'; K(pw.outputs[0], mxx.inputs[0]); K(st.outputs[0], mxx.inputs[1]); em.inputs[0].default_value = (*S.lin(color), 1); em.inputs[1].default_value = k; K(mxx.outputs[0], mx.inputs[0]); K(tr.outputs[0], mx.inputs[1]); K(em.outputs[0], mx.inputs[2]); K(mx.outputs[0], ou.inputs[0]); ME[name].materials.clear(); ME[name].materials.append(m); return name
def waterfall(cx, y, w, z0, z1, a='#6FC7DC', b='#FFFFFF', glow=.3, reach=.9):
    """Falling water, a curved sheet from height z1 down to z0. Returns a function that sets the time."""
    n, m = 34, 12; s, u = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing='ij'); X = cx + (u - .5) * w * (1 + .10 * np.sin(7 * s) + .12 * s); Yy = y - reach * np.minimum(1, s * 4) ** .5 - .18 * np.sin(u * np.pi) - .05 * np.sin(u * 17 + 3 * s); Zz = z1 - (z1 - z0) * np.maximum(0, s - .03) / .97; V = np.stack([X, Yy, Zz], -1).reshape(-1, 3); f = [(i * m + j, i * m + j + 1, i * m + m + j + 1, i * m + m + j) for i in range(n - 1) for j in range(m - 1)]; me = bpy.data.meshes.new('fall'); me.from_pydata(V.tolist(), [], f); l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.stack([u, s], -1).reshape(-1, 2)[np.array(f).ravel()].astype('f4').ravel())
    M_ = bpy.data.materials.new('fall'); M_.use_nodes = True; t = M_.node_tree; N, K = t.nodes.new, t.links.new; P_ = t.nodes['Principled BSDF']; uv, mp, no, cr = [N('ShaderNode' + q) for q in ('UVMap', 'Mapping', 'TexNoise', 'ValToRGB')]; mp.inputs['Scale'].default_value = (w * 4.2, (z1 - z0) * .55, 1); no.inputs['Scale'].default_value = 1.6; no.inputs['Detail'].default_value = 2; e = cr.color_ramp.elements; e[0].position, e[0].color, e[1].position, e[1].color = .36, (*S.lin(a), 1), .60, (*S.lin(b), 1); K(uv.outputs[0], mp.inputs[0]); K(mp.outputs[0], no.inputs[0]); K(no.outputs[0], cr.inputs[0]); K(cr.outputs[0], P_.inputs['Base Color']); K(cr.outputs[0], P_.inputs['Emission Color']); P_.inputs['Emission Strength'].default_value = glow; P_.inputs['Roughness'].default_value = .35
    me.materials.append(M_); me.polygons.foreach_set('use_smooth', [True] * len(f)); o = bpy.data.objects.new('fall', me); bpy.context.collection.objects.link(o)
    def at_(q): mp.inputs['Location'].default_value = (0, -(z1 - z0) * .55 * .62 * q, .15 * q)
    return at_
def tint(o):
    """The figure can change its colour: returns f(hue below, hue above, height of the border -1..1, brightness); hue 0 = its own colours, 1 = once round the circle."""
    H = []
    for i, m in enumerate(o.data.materials):
        if not m.name.startswith('clay'): continue
        m = m.copy(); o.data.materials[i] = m; t = m.node_tree; N, K = t.nodes.new, t.links.new; b = t.nodes['Principled BSDF'].inputs['Base Color']; src = b.links[0].from_socket; hs, tc, sp, mr, mx = [N('ShaderNode' + q) for q in ('HueSaturation', 'TexCoord', 'SeparateXYZ', 'MapRange', 'MapRange')]; K(tc.outputs['Object'], sp.inputs[0]); K(sp.outputs[2], mr.inputs[0]); mr.interpolation_type = 'SMOOTHSTEP'; K(mr.outputs[0], mx.inputs[0]); K(mx.outputs[0], hs.inputs['Hue']); K(src, hs.inputs['Color']); K(hs.outputs[0], b); H.append((hs, mr, mx))
    def f(lo, hi, z, v=1.0):
        for hs, mr, mx in H: mr.inputs[1].default_value, mr.inputs[2].default_value = z - .16, z + .16; mx.inputs[3].default_value, mx.inputs[4].default_value = .5 + lo, .5 + hi; hs.inputs['Value'].default_value = v
    return f
def crystals(*names):
    """The 'glass' parts of these props become crystal: they glow with their own colour, o.color[0] times (so every copy has its own brightness)."""
    m = bpy.data.materials.get('crystal')
    if not m:
        m = bpy.data.materials.new('crystal'); m.use_nodes = True; t = m.node_tree; N, K = t.nodes.new, t.links.new; b = t.nodes['Principled BSDF'].inputs; vc, oi, sp, lw, mu, ma = [N('ShaderNode' + q) for q in ('VertexColor', 'ObjectInfo', 'SeparateColor', 'LayerWeight', 'Math', 'Math')]; vc.layer_name = 'Col'; K(vc.outputs[0], b['Base Color']); K(vc.outputs[0], b['Emission Color']); K(oi.outputs['Color'], sp.inputs[0]); lw.inputs[0].default_value = .4; ma.operation = 'MULTIPLY_ADD'; K(lw.outputs['Facing'], ma.inputs[0]); ma.inputs[1].default_value, ma.inputs[2].default_value = -.75, 1.1; mu.operation = 'MULTIPLY'; K(sp.outputs[0], mu.inputs[0]); K(ma.outputs[0], mu.inputs[1]); K(mu.outputs[0], b['Emission Strength']); b['Roughness'].default_value = .16; b['Coat Weight'].default_value = .7; b['Coat Roughness'].default_value = .04; m.cycles.emission_sampling = 'NONE'
    for n in names: ME[n].materials[:] if False else [ME[n].materials.__setitem__(i, m) for i, q in enumerate(ME[n].materials) if q.name.startswith('glass')]
def cave(name, ys, cx, fz, W, H, rgb, n=72):
    """The inside of a cave along y: cx, fz (floor), W (half width), H (height) are arrays over ys; rgb(phi, y, z) gives the colours. It takes no light away (no shadow), so sky and sun light the inside."""
    ph = np.radians(np.linspace(-28, 208, n)); P_, Y = np.meshgrid(ph, ys); q = 1 + .085 * np.sin(3 * P_ + .9 * Y) + .055 * np.sin(7 * P_ - 1.6 * Y + 1) + .035 * np.sin(13 * P_ + 2.7 * Y); X = cx[:, None] + W[:, None] * np.cos(P_) * q; Zz = fz[:, None] + H[:, None] * np.sin(P_) * q; o = S.grid(name, ph, ys, Zz, rgb(P_, Y, Zz), 'clay'); o.data.vertices.foreach_set('co', np.stack([X, Y, Zz], -1).astype('f4').ravel()); o.data.update(); matt(o, .75); o.visible_shadow = o.visible_diffuse = False; return o
