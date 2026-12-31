"""The prop department: small things for the menus (signs, medals, pictures of the cards), made like the props of an animated film.
Real stuffs (gold, brass, oak, leather with stitches, enamel, glass, wool, paper, feathers) under one warm key light, a cool fill and a rim, path traced with Cycles.
Everything here is Fletch's own. Run with /home/claude/blender/venv/bin/python; axes: x right, y up, z towards the viewer (as in the game)."""
import bpy, bmesh, math, os, sys, random
import numpy as np
from mathutils import Vector, Matrix, Euler

HERE = os.path.dirname(os.path.abspath(__file__)); FONT = os.path.join(HERE, '..', '..', 'game', 'assets', 'fonts')


def lin(c, a=None):
    if not isinstance(c, str): return tuple(c)
    r = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]; r = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in r]
    return (*r, 1.) if a else tuple(r)
def P(x, y, z=0): return Vector((x, -z, y))                                   # the axes of the game to those of Blender
def R(rx=0, ry=0, rz=0):                                                      # turns in the axes of the game, degrees: first z, then x, then y
    f = lambda a, ax: Matrix.Rotation(math.radians(a), 4, ax); return f(ry, 'Z') @ f(rx, 'X') @ f(-rz, 'Y')
def mat4(loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    s = (s, s, s) if isinstance(s, (int, float)) else s; return Matrix.Translation(P(*loc)) @ R(*rot) @ Matrix.Diagonal((s[0], s[2], s[1], 1))


# ---------------------------------------------------------------- the studio
def studio(w=512, h=None, spp=96, clear=True, lens=90, eye=(0, .55, 8.6), look=(0, 0, 0), span=2.3, key=1., warm='#FFE9CC', cool='#A8C2FF', rim=1., world=1.05, threads=0, look2=None):
    """An empty stage with its light. span: so much of the scene fits into the height of the picture."""
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .015
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.max_bounces = 10; c.diffuse_bounces = 4; c.glossy_bounces = 5; c.transmission_bounces = 8; c.transparent_max_bounces = 12
    c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.blur_glossy = .3; s.render.film_transparent = clear; s.render.resolution_x, s.render.resolution_y = w, h or w
    if threads: s.render.threads_mode = 'FIXED'; s.render.threads = threads
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA' if clear else 'RGB'; s.render.image_settings.color_depth = '16'
    # the room around: a warm ceiling, cool walls, a bright window that gold and glass can mirror
    wd = bpy.data.worlds.new('room'); s.world = wd; wd.use_nodes = True; T = wd.node_tree; n = T.nodes; bg = n['Background']; tc = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); mp = n.new('ShaderNodeMapRange'); rp = n.new('ShaderNodeValToRGB')
    T.links.new(tc.outputs['Generated'], sp.inputs[0]); T.links.new(sp.outputs['Z'], mp.inputs[0]); mp.inputs[1].default_value = -1; mp.inputs[2].default_value = 1; T.links.new(mp.outputs[0], rp.inputs[0])
    e = rp.color_ramp.elements; e[0].position, e[0].color = .0, lin('#5B3A3C', 1); e[1].position, e[1].color = 1., lin('#FFF8EC', 1)
    for p, q in ((.40, '#8A6468'), (.50, '#C9A79C'), (.62, '#F3DDC8'), (.80, '#FFF1DC')): x = e.new(p); x.color = lin(q, 1)
    T.links.new(rp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = world
    cam = bpy.data.cameras.new('cam'); cam.lens = lens; o = bpy.data.objects.new('cam', cam); s.collection.objects.link(o); E, L = P(*eye), P(*look); d = (E - L).length; o.location = E; o.rotation_euler = (L - E).to_track_quat('-Z', 'Y').to_euler(); s.camera = o
    cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 24; cam.lens = 24 * d / span
    softbox((-3.6, 4.6, 5.2), look, 3.4, 620 * key, warm); softbox((4.8, 1.6, 4.4), look, 4.2, 110 * key, cool); softbox((2.4, 4.4, -4.6), look, 2.6, 640 * rim, '#FFF6EA'); softbox((-4.4, .8, -3.4), look, 2.2, 260 * rim, '#FFC98F'); softbox((0, -4.2, 3.2), look, 3.0, 46 * key, '#FFB98A')
    return s
def softbox(p, look, size, power, color='#FFFFFF', size2=None, seen=True):
    d = bpy.data.lights.new('box', 'AREA'); d.energy, d.color, d.size = power, lin(color), size
    if size2: d.shape = 'RECTANGLE'; d.size_y = size2
    o = bpy.data.objects.new('box', d); bpy.context.scene.collection.objects.link(o); o.location = P(*p); o.rotation_euler = (P(*look) - P(*p)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = seen; return o
def lamp(p, power, color='#FFC98A', r=.05):
    d = bpy.data.lights.new('lamp', 'POINT'); d.energy, d.color, d.shadow_soft_size = power, lin(color), r; o = bpy.data.objects.new('lamp', d); bpy.context.scene.collection.objects.link(o); o.location = P(*p); return o
def shoot(path):
    s = bpy.context.scene; s.render.filepath = path; os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True); bpy.ops.render.render(write_still=True)


# ---------------------------------------------------------------- stuffs
class N:
    """A material as a small program: N('gold') … m.link(...)"""
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.n = s.t.nodes; s.b = s.n['Principled BSDF']; s.o = s.luck = None
    def new(s, kind, **k):
        x = s.n.new('ShaderNode' + kind)
        for a, v in k.items():
            if hasattr(x, a): setattr(x, a, v)
            else: x.inputs[a.replace('_', ' ')].default_value = v
        return x
    def link(s, a, b): s.t.links.new(a, b); return s
    def set(s, **k):
        for a, v in k.items(): s.b.inputs[a.replace('_', ' ')].default_value = lin(v, 1) if isinstance(v, str) else v
        return s
    def coord(s, scale=(1, 1, 1), kind='Object', rot=(0, 0, 0)):
        if s.o is None: s.o = s.new('TexCoord')
        mp = s.new('Mapping'); mp.inputs['Scale'].default_value = scale; mp.inputs['Rotation'].default_value = rot; s.link(s.o.outputs[kind], mp.inputs[0])
        if s.luck is None: i = s.new('ObjectInfo'); s.luck = s.math('MULTIPLY', i.outputs['Random'], 31.)   # no two planks have the same grain
        s.link(s.luck, mp.inputs['Location']); return mp.outputs[0]
    def noise(s, scale=5, detail=4, rough=.55, at=None, dist=0): x = s.new('TexNoise', Scale=scale, Detail=detail, Roughness=rough, Distortion=dist); s.link(at or s.coord(), x.inputs['Vector']); return x.outputs[0]
    def ramp(s, src, stops):
        r = s.new('ValToRGB'); s.link(src, r.inputs[0]); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for x, (p, c) in zip(e, stops): x.position = p; x.color = lin(c, 1) if isinstance(c, str) else (c, c, c, 1)
        return r.outputs[0]
    def bump(s, h, strength=.2, dist=.02, under=None):
        b = s.new('Bump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist; s.link(h, b.inputs['Height'])
        if under is not None: s.link(under, b.inputs['Normal'])
        s.link(b.outputs[0], s.b.inputs['Normal']); return b.outputs[0]
    def math(s, op, a, b): x = s.new('Math', operation=op); [s.link(v, x.inputs[i]) if hasattr(v, 'links') else setattr(x.inputs[i], 'default_value', v) for i, v in enumerate((a, b))]; return x.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        x = s.new('MixRGB', blend_type=mode)
        for i, v in enumerate((f, a, b)):
            if hasattr(v, 'links'): s.link(v, x.inputs[i])
            else: x.inputs[i].default_value = lin(v, 1) if isinstance(v, str) else v
        return x.outputs[0]
    def edge(s, r=.03): x = s.new('Bevel', samples=6); x.inputs['Radius'].default_value = r; g = s.new('NewGeometry'); d = s.new('VectorMath', operation='DOT_PRODUCT'); s.link(x.outputs[0], d.inputs[0]); s.link(g.outputs['Normal'], d.inputs[1]); return d.outputs['Value']


MATS = {}
def stuff(kind, color=None, **k):
    key = (kind, color, tuple(sorted(k.items()))); m = MATS.get(key)
    try:
        if m and m.name: return m
    except ReferenceError: pass
    f = globals()['m_' + kind]; MATS[key] = m = f(**k) if color is None else f(color, **k); return m
def m_gold(c=None, rough=.2, hammer=.0):
    n = N('gold'); n.set(Base_Color=c or '#FFD766', Metallic=.86, Roughness=rough, Specular_Tint='#FFF0C0', Emission_Color='#FFA81E', Emission_Strength=.13); q = n.noise(7, 5, .6); n.link(n.ramp(q, [(.3, rough * .8), (.7, rough * 1.5)]), n.b.inputs['Roughness'])
    g = n.noise(3.2, 2, .4); f = n.noise(60, 3, .6); h = n.math('ADD', n.math('MULTIPLY', g, .8 + hammer), n.math('MULTIPLY', f, .06)); n.bump(h, .18, .03); n.set(Coat_Weight=.35, Coat_Roughness=.12); return n.m
def m_steel(c=None, rough=.26):
    n = N('steel'); n.set(Base_Color=c or '#C9D3E6', Metallic=1., Roughness=rough); q = n.noise(9, 5, .6); n.link(n.ramp(q, [(.3, rough * .8), (.75, rough * 1.5)]), n.b.inputs['Roughness']); n.bump(n.noise(40, 3), .06, .01); return n.m
def m_enamel(c='#E8344E', deep=None, rough=.16, sss=.12, grain=.0):
    """Lacquer over a coloured body: toys of tin, buttons, hearts."""
    n = N('enamel'); q = n.noise(2.2, 3, .5); col = n.mix(n.ramp(q, [(.35, 0.), (.75, 1.)]), c, deep or c); n.link(col, n.b.inputs['Base Color']); n.set(Roughness=.38, Coat_Weight=1., Coat_Roughness=rough * .5, Coat_IOR=1.55, Subsurface_Weight=sss, Subsurface_Radius=(.12, .07, .05), Subsurface_Scale=.6)
    n.bump(n.noise(5, 3), .05 + grain, .03); return n.m
def m_clay(c='#F6EFE2', rough=.5, sss=.2, bump=.12):
    n = N('clay'); q = n.noise(3, 4, .6); n.link(n.mix(.08, c, n.ramp(q, [(.3, '#B9A9A0'), (.7, '#FFFFFF')]), 'OVERLAY'), n.b.inputs['Base Color']); n.set(Roughness=rough, Subsurface_Weight=sss, Subsurface_Radius=(.1, .06, .045), Subsurface_Scale=.7, Coat_Weight=.15, Coat_Roughness=.3)
    n.bump(n.math('ADD', n.math('MULTIPLY', n.noise(7, 4), .7), n.math('MULTIPLY', n.noise(40, 3), .12)), bump, .03); return n.m
def m_wood(c='#A8642F', dark='#5E2F12', along='x', scale=1., gloss=.35, bump=.35):
    """Planed oak with a waxed face: long fibres, darker rings."""
    ax = dict(x=(1.2, 9, 9), y=(9, 9, 1.2), z=(9, 1.2, 9))[along]; n = N('wood'); v = n.coord(tuple(a * scale for a in ax)); f = n.noise(2.2, 7, .62, v, .8); w = n.new('TexWave', wave_type='RINGS', rings_direction='SPHERICAL'); w.inputs['Scale'].default_value = .5; w.inputs['Distortion'].default_value = 7; w.inputs['Detail'].default_value = 3; w.inputs['Detail Scale'].default_value = 1.2
    n.link(n.coord(tuple(a * scale * .55 for a in ax)), w.inputs['Vector']); h = n.math('ADD', n.math('MULTIPLY', f, .65), n.math('MULTIPLY', w.outputs['Fac'], .35)); n.link(n.ramp(h, [(.22, dark), (.52, c), (.8, c)]), n.b.inputs['Base Color'])
    e = n.edge(.035); col = n.n[n.b.inputs['Base Color'].links[0].from_node.name].outputs[0]; n.link(n.mix(n.ramp(e, [(.86, .55), (.995, 0.)]), col, '#E9B57C'), n.b.inputs['Base Color']); n.set(Roughness=.48, Coat_Weight=gloss, Coat_Roughness=.22); n.bump(h, bump, .02); return n.m
def m_leather(c='#7A4BD0', dark=None, rough=.46):
    n = N('leather'); v = n.new('TexVoronoi', Scale=34); v.feature = 'DISTANCE_TO_EDGE'; n.link(n.coord(), v.inputs['Vector']); q = n.noise(3, 4, .6); n.link(n.mix(n.ramp(q, [(.3, 1.), (.7, 0.)]), c, dark or c), n.b.inputs['Base Color']); n.set(Roughness=rough, Coat_Weight=.25, Coat_Roughness=.35, Sheen_Weight=.15)
    n.bump(n.math('ADD', n.ramp(v.outputs[0], [(.0, 0.), (.12, 1.)]), n.math('MULTIPLY', n.noise(6), .6)), .16, .012); return n.m
def m_cloth(c='#F2B632', weave=46, rough=.8):
    n = N('cloth'); a = n.new('TexWave', wave_type='BANDS', bands_direction='X', Scale=weave); b = n.new('TexWave', wave_type='BANDS', bands_direction='Z', Scale=weave); [n.link(n.coord(), x.inputs['Vector']) for x in (a, b)]; h = n.math('MULTIPLY', a.outputs['Fac'], b.outputs['Fac'])
    n.link(n.mix(n.ramp(h, [(0, .28), (.6, 0.)]), c, '#1A0E22'), n.b.inputs['Base Color']); n.set(Roughness=rough, Sheen_Weight=.6, Sheen_Roughness=.4, Subsurface_Weight=.06); n.bump(h, .4, .012); return n.m
def m_satin(c='#F4B51E', dark=None, rough=.34):
    n = N('satin'); q = n.noise(2.4, 3, .5); n.link(n.mix(n.ramp(q, [(.35, 0.), (.7, 1.)]), c, dark or c), n.b.inputs['Base Color']); n.set(Roughness=rough, Anisotropic=.6, Sheen_Weight=.5, Sheen_Roughness=.3, Coat_Weight=.2, Coat_Roughness=.3); w = n.new('TexWave', wave_type='BANDS', bands_direction='X', Scale=60.); n.link(n.coord(), w.inputs['Vector']); n.bump(w.outputs['Fac'], .08, .006); return n.m
def m_ice(c='#BFE8FF', rough=.12): return N('ice').set(Base_Color=c, Transmission_Weight=.55, Roughness=rough, IOR=1.31, Subsurface_Weight=.5, Subsurface_Radius=(.2, .4, .5), Subsurface_Scale=.6, Coat_Weight=1., Coat_Roughness=.04, Emission_Color='#7FD0FF', Emission_Strength=.10).m
def m_globe(c='#2E8DF2', land='#66C46C', at=.53, scale=1.6):
    n = N('globe'); q = n.noise(scale, 6, .55); k = n.ramp(q, [(at - .012, 0.), (at + .012, 1.)]); n.link(n.mix(k, c, land), n.b.inputs['Base Color']); n.set(Roughness=.38, Coat_Weight=1., Coat_Roughness=.06); n.bump(k, .5, .05); return n.m
def m_felt(c='#E8344E', rough=.95):
    n = N('felt'); q = n.noise(30, 8, .8); n.link(n.mix(n.ramp(q, [(.35, .30), (.65, 0.)]), c, '#2A1030'), n.b.inputs['Base Color']); n.set(Roughness=rough, Sheen_Weight=1., Sheen_Roughness=.35, Sheen_Tint='#FFFFFF', Subsurface_Weight=.1); n.bump(q, .55, .03); return n.m
def m_paper(c='#FFF7E6', rough=.75):
    n = N('paper'); q = n.noise(22, 6, .7); n.link(n.mix(n.ramp(q, [(.3, .10), (.7, 0.)]), c, '#C9A777'), n.b.inputs['Base Color']); n.set(Roughness=rough, Subsurface_Weight=.12, Subsurface_Radius=(.05, .04, .03), Specular_IOR_Level=.3); n.bump(q, .10, .01); return n.m
def m_glass(c='#FFFFFF', rough=.02, ior=1.45): return N('glass').set(Base_Color=c, Transmission_Weight=1., Roughness=rough, IOR=ior).m
def m_jelly(c='#FFB21F', rough=.08): return N('jelly').set(Base_Color=c, Transmission_Weight=.35, Roughness=rough, IOR=1.4, Subsurface_Weight=.8, Subsurface_Radius=(.4, .22, .1), Subsurface_Scale=.8, Coat_Weight=1., Coat_Roughness=.03).m
def m_glow(c='#FFD27A', power=6.): return N('glow').set(Base_Color=c, Emission_Color=c, Emission_Strength=power, Roughness=.4).m
def m_stone(c='#C9C2D6', dark='#7F7896'):
    n = N('stone'); q = n.noise(4, 8, .65); n.link(n.ramp(q, [(.25, dark), (.7, c)]), n.b.inputs['Base Color']); n.set(Roughness=.85); n.bump(n.math('ADD', q, n.math('MULTIPLY', n.noise(26, 5), .25)), .5, .04); return n.m
def m_leaf(c='#58B43C', dark='#2F7A2C'):
    n = N('leaf'); q = n.noise(3, 4); n.link(n.ramp(q, [(.3, dark), (.65, c)]), n.b.inputs['Base Color']); n.set(Roughness=.42, Subsurface_Weight=.35, Subsurface_Radius=(.05, .12, .03), Coat_Weight=.2, Coat_Roughness=.3); n.bump(n.noise(18, 4), .12, .02); return n.m
def m_vane(c='#FFF3D9', rough=.62):
    """The barbs of a feather: fine lines that run away from its quill (uv: x along the quill, y out)."""
    n = N('vane'); uv = n.new('UVMap'); sp = n.new('SeparateXYZ'); n.link(uv.outputs[0], sp.inputs[0]); k = n.math('ADD', sp.outputs[0], n.math('MULTIPLY', sp.outputs[1], -.55)); w = n.new('TexWave', wave_type='BANDS', bands_direction='X', Scale=11., Distortion=.6, Detail=2.); cb = n.new('CombineXYZ'); n.link(k, cb.inputs[0]); n.link(cb.outputs[0], w.inputs['Vector'])
    n.link(n.mix(n.ramp(w.outputs['Fac'], [(.0, .22), (.5, 0.)]), c, '#6E4A5E'), n.b.inputs['Base Color']); n.set(Roughness=rough, Subsurface_Weight=.25, Subsurface_Radius=(.08, .06, .05), Sheen_Weight=.4); n.bump(w.outputs['Fac'], .45, .02); return n.m


# ---------------------------------------------------------------- shapes
class put:
    """with put((x, y, z), (rx, ry, rz), size): everything made inside is moved together."""
    def __init__(s, loc=(0, 0, 0), rot=(0, 0, 0), k=1, M=None): s.M = M if M is not None else mat4(loc, rot, k)
    def __enter__(s): s.old = {o.name for o in bpy.data.objects}; return s
    def __exit__(s, *a):
        for o in bpy.data.objects:
            if o.name not in s.old: o.matrix_world = s.M @ o.matrix_world
def to(d):
    """Turns the y axis of the game into the direction d."""
    return P(0, 1, 0).rotation_difference(P(*d)).to_matrix().to_4x4()
def obj(me, m, M=None, smooth=True, bevel=0, seg=4, sub=0, angle=40):
    o = bpy.data.objects.new(me.name, me); bpy.context.scene.collection.objects.link(o); [me.materials.append(x) for x in (m if isinstance(m, (list, tuple)) else [m])]
    if M is not None: o.matrix_world = M
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(30); b.harden_normals = False
    if sub: b = o.modifiers.new('s', 'SUBSURF'); b.levels = b.render_levels = sub
    if smooth:
        for p in me.polygons: p.use_smooth = True
        if not sub: w = o.modifiers.new('n', 'WEIGHTED_NORMAL'); w.keep_sharp = False; w.weight = 60
    return o
def bm_mesh(fn, name='m'): me = bpy.data.meshes.new(name); b = bmesh.new(); fn(b); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); return me
def box(size, m, loc=(0, 0, 0), rot=(0, 0, 0), r=.06, seg=5):
    x, y, z = size; me = bm_mesh(lambda b: (bmesh.ops.create_cube(b, size=1), bmesh.ops.scale(b, vec=(x, z, y), verts=b.verts))); return obj(me, m, mat4(loc, rot), bevel=min(r, min(size) * .499), seg=seg)
def ball(r, m, loc=(0, 0, 0), rot=(0, 0, 0), s=1): me = bm_mesh(lambda b: bmesh.ops.create_uvsphere(b, u_segments=64, v_segments=40, radius=1)); k = (r, r, r) if isinstance(r, (int, float)) else r; return obj(me, m, mat4(loc, rot, k))
def lathe(prof, m, loc=(0, 0, 0), rot=(0, 0, 0), n=96, sub=0, close=False):
    """prof: (radius, height) from below to above; round about the y axis."""
    def f(b):
        rows = []
        for r, h in prof: rows.append([b.verts.new((0, 0, h))] if r <= 1e-5 else [b.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), h)) for i in range(n)])
        for p, q in zip(rows, rows[1:] + ([rows[0]] if close else [])):
            for i in range(n):
                j = (i + 1) % n; v = [p[i % len(p)], p[j % len(p)], q[j % len(q)], q[i % len(q)]]; v = [x for k, x in enumerate(v) if x not in v[:k]]
                if len(v) > 2: b.faces.new(v)
    return obj(bm_mesh(f), m, mat4(loc, rot), sub=sub)
def soft(prof, k=6):
    """A profile whose corners are rounded (Chaikin)."""
    for _ in range(k if k < 4 else 3): prof = [prof[0]] + [q for a, b in zip(prof, prof[1:]) for q in ((a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75))] + [prof[-1]]
    return prof
def cyl(r, h, m, loc=(0, 0, 0), rot=(0, 0, 0), e=.03, r2=None):
    r2 = r if r2 is None else r2; a = np.linspace(0, math.pi / 2, 6); p = [(0, -h / 2)] + [(r - e + e * math.sin(t), -h / 2 + e - e * math.cos(t)) for t in a] + [(r2 - e + e * math.cos(t), h / 2 - e + e * math.sin(t)) for t in a] + [(0, h / 2)]; return lathe(p, m, loc, rot)
def torus(r, t, m, loc=(0, 0, 0), rot=(0, 0, 0)): me = bm_mesh(lambda b: None); return lathe([(r + t * math.cos(a), t * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 25)[:-1]], m, loc, rot, close=True)
def plate(pts, depth, m, loc=(0, 0, 0), rot=(0, 0, 0), r=.05, seg=5, holes=(), s=1):
    """A flat outline (x, y) with a thickness and round edges."""
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = max(1e-4, depth / 2 - r); cu.bevel_depth = r; cu.bevel_resolution = seg; cu.offset = -r
    for ring in (pts, *holes):
        q = cu.splines.new('POLY'); q.points.add(len(ring) - 1); q.use_cyclic_u = True
        for a, (x, y) in zip(q.points, ring): a.co = (x * s, y * s, 0, 1)
    o = bpy.data.objects.new('c', cu); bpy.context.scene.collection.objects.link(o); [cu.materials.append(x) for x in (m if isinstance(m, (list, tuple)) else [m])]; o.matrix_world = Matrix.Translation(P(*loc)) @ R(*rot) @ Matrix.Rotation(math.pi / 2, 4, 'X'); return o
def tube(pts, r, m, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, flat=1., closed=False, taper=None):
    """A round thing along points (x, y, z)."""
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 10; cu.use_fill_caps = True; cu.resolution_u = 24; q = cu.splines.new('NURBS' if smooth else 'POLY'); q.points.add(len(pts) - 1); q.use_cyclic_u = closed
    if smooth: q.order_u = 4; q.use_endpoint_u = True
    for i, (a, p) in enumerate(zip(q.points, pts)): a.co = (*P(*p), 1); a.radius = taper[i] if taper else 1
    o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m); o.matrix_world = mat4(loc, rot, (1, 1, flat)); return o
def puff(pts, thick, m, loc=(0, 0, 0), rot=(0, 0, 0), round_=.5, res=.028, s=1, ridge=0.):
    """A cushion over an outline: highest in the middle, round at the edge (stars, hearts, leaves). ridge: 0 soft … 1 with edges that run to the middle."""
    from math import hypot
    Q = np.array(pts, float) * s; A, B = Q, np.roll(Q, -1, 0); lo, hi = Q.min(0) - res, Q.max(0) + res; nx, ny = (int(round((hi[i] - lo[i]) / res)) + 1 for i in (0, 1)); X, Y = np.meshgrid(np.linspace(lo[0], hi[0], nx), np.linspace(lo[1], hi[1], ny)); p = np.stack([X, Y], -1)
    d = np.full(X.shape, 9.); ins = np.zeros(X.shape, bool)
    for a, b in zip(A, B):
        e = b - a; t = np.clip(((p - a) @ e) / (e @ e), 0, 1)[..., None]; d = np.minimum(d, np.linalg.norm(p - a - t * e, axis=-1)); c = (a[1] > Y) != (b[1] > Y); ins ^= c & (X < (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1] + 1e-12) + a[0])
    top = d[ins].max(); d = np.where(ins, d, 0.)
    if ridge < 1:                                                                # a soft height: the membrane over the outline
        u = np.sqrt(np.maximum(d, 0)) * .6
        for _ in range(int(260 * (.028 / res))): v = u.copy(); v[1:-1, 1:-1] = .25 * (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2]) + res * res * .9; u = np.where(ins, v, 0.)
        q = np.sqrt(np.maximum(u / u.max(), 0)); q2 = np.sqrt(np.clip(1 - (1 - np.minimum(d / (top * max(round_, .05)), 1)) ** 2, 0, 1)); k = (q * .6 + q2 * .4) * (1 - ridge) + ridge * (d / top) ** .8
    else: k = d / top
    def f(b):
        V = {}
        def at(i, j, sgn):
            key = (i, j, sgn if k[j, i] > 1e-6 else 0)
            if key not in V: V[key] = b.verts.new((X[j, i], -sgn * thick * k[j, i], Y[j, i]))
            return V[key]
        for sgn in (1, -1):
            for j in range(ny - 1):
                for i in range(nx - 1):
                    c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                    if sum(ins[y, x] for x, y in c) == 0: continue
                    v = [at(x, y, sgn) for x, y in c]; v = [x for n_, x in enumerate(v) if x not in v[:n_]]
                    if len(v) > 2:
                        try: b.faces.new(v if sgn > 0 else v[::-1])
                        except ValueError: pass
        # the rim: points outside move onto the outline
        for (i, j, sg), v in V.items():
            if not ins[j, i]:
                q0 = np.array([X[j, i], Y[j, i]]); best, bd = q0, 9
                for a, c in zip(A, B):
                    e = c - a; t = max(0, min(1, ((q0 - a) @ e) / (e @ e))); h = a + t * e; dd = hypot(*(h - q0))
                    if dd < bd: bd, best = dd, h
                v.co.x, v.co.z = best
    me = bm_mesh(f); o = obj(me, m, mat4(loc, rot)); o.modifiers.clear(); sm = o.modifiers.new('s', 'SMOOTH'); sm.factor = .5; sm.iterations = 4; sb = o.modifiers.new('u', 'SUBSURF'); sb.levels = sb.render_levels = 1; return o
def text(t, size, depth, m, loc=(0, 0, 0), rot=(0, 0, 0), r=.02, font='nunito'):
    f = '/tmp/film-nunito-black.ttf'
    if not os.path.exists(f): letters(f)
    cu = bpy.data.curves.new('x', 'FONT'); cu.body = t; cu.size = size; cu.font = bpy.data.fonts.load(f, check_existing=True); cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = max(1e-4, depth / 2 - r); cu.bevel_depth = r; cu.bevel_resolution = 4; o = bpy.data.objects.new('x', cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m)
    o.matrix_world = Matrix.Translation(P(*loc)) @ R(*rot) @ Matrix.Rotation(math.pi / 2, 4, 'X'); return o
def letters(out, wght=900):
    """Our Nunito as a font of one weight that Blender can read (made by the Python of the machine, which has fontTools)."""
    import subprocess
    code = "import sys; from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont as I; f = I(TTFont(sys.argv[1]), {'wght': int(sys.argv[3])}); f.flavor = None; f.save(sys.argv[2])"
    subprocess.run(['python3', '-c', code, os.path.join(FONT, 'nunito-latin.woff2'), out, str(wght)], check=True)
def along(pts, step, closed=False):
    """Places and directions at equal distances along a line of points."""
    p = [Vector(q) for q in pts] + ([Vector(pts[0])] if closed else []); L = [0]
    for a, b in zip(p, p[1:]): L.append(L[-1] + (b - a).length)
    n = max(1, round(L[-1] / step)); out = []
    for i in range(n if closed else n + 1):
        s = L[-1] * i / n; k = max(0, min(len(p) - 2, next((j for j in range(len(L) - 1) if L[j + 1] >= s), len(L) - 2))); u = (s - L[k]) / max(1e-9, L[k + 1] - L[k]); out.append((p[k].lerp(p[k + 1], u), (p[k + 1] - p[k]).normalized()))
    return out
def stitches(pts, m, step=.09, r=.013, l=.6, closed=True, lift=.004):
    """A seam: short threads one after the other (points in the axes of the game)."""
    for c, d in along(pts, step, closed): a, b = c - d * step * l / 2, c + d * step * l / 2; mid = c + Vector((0, 0, lift + r * .9)); tube([tuple(a), tuple(a.lerp(mid, .7)), tuple(mid), tuple(b.lerp(mid, .7)), tuple(b)], r, m)
def rounded(w, h, r, n=8):
    return [(sx * (w - r) + r * math.cos(a), sy * (h - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(np.linspace(a0, a0 + 90, n))]
def star(r=1, q=.5, n=5, turn=0): return [(math.sin(i * math.pi / n + turn) * (r if i % 2 == 0 else r * q), math.cos(i * math.pi / n + turn) * (r if i % 2 == 0 else r * q)) for i in range(2 * n)]
def fillet(pts, r, n=7):
    """Corners of an outline become arcs."""
    out = []; Q = [Vector((*p, 0)) for p in pts]
    for i, c in enumerate(Q):
        a, b = Q[i - 1], Q[(i + 1) % len(Q)]; u, v = (a - c), (b - c); lu, lv = u.length, v.length; u.normalize(); v.normalize(); ang = math.acos(max(-1, min(1, u.dot(v)))); t = min(r / max(1e-6, math.tan(ang / 2)), lu * .48, lv * .48); p, q = c + u * t, c + v * t
        for k in range(n): w = k / (n - 1); e = p * (1 - w) ** 2 + c * 2 * w * (1 - w) + q * w ** 2; out.append((e.x, e.y))
    return out


# ---------------------------------------------------------------- the arrow of the game: a shaft, a head, two real feathers
HEAD = [(0, .50), (.43, -.02), (.43, -.16), (.15, -.11), (-.15, -.11), (-.43, -.16), (-.43, -.02)]
def feather(side, l, w, m, M, cut=2):
    """Half a feather beside the shaft: a thin curved sheet with a notched edge."""
    n, k = 46, 12; seed = random.Random(side * 7 + int(l * 100)); notch = sorted(seed.sample(range(8, n - 6), cut))
    def f(b):
        uv = b.loops.layers.uv.new('UVMap'); V = []; UV = []
        for i in range(n + 1):
            u = i / n; prof = (min(1, u / .16) ** .6) * (min(1, (1 - u) / .34) ** .8); wid = w * prof; back = -.42 * wid; row, rv = [], []
            for near in notch:
                if abs(i - near) < 2: wid *= .80
            for j in range(k + 1): v = j / k; row.append(b.verts.new((side * wid * v, -.10 * w * math.sin(v * math.pi * .55) - .012, (u - .5) * l + back * v))); rv.append((u * l * 2.4, v * w * 2.4))
            V.append(row); UV.append(rv)
        for i in range(n):
            for j in range(k):
                q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; fc = b.faces.new([V[a][c] for a, c in q])
                for lp, (a, c) in zip(fc.loops, q): lp[uv].uv = UV[a][c]
    me = bm_mesh(f); o = obj(me, m, M); o.modifiers.clear(); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .022; s.offset = 0; sb = o.modifiers.new('u', 'SUBSURF'); sb.levels = sb.render_levels = 1; return o
def arrow(shaft, head, vane, loc=(0, 0, 0), rot=(0, 0, 0), l=1., s=1., band=None):
    """l: half its length, s: how thick. shaft, head, vane, band: stuffs."""
    M = mat4(loc, rot, s); L = l / s; T = lambda o: (setattr(o, 'matrix_world', M @ o.matrix_world), o)[1]
    T(lathe([(0, -L - .02), (.075, -L - .02), (.10, -L + .02), (.10, L - .42), (0, L - .42)], shaft, n=48)); T(puff(fillet(HEAD, .05), .17, head, (0, L - .50, 0), res=.02, ridge=.35)); T(lathe(soft([(0, L - .66), (.13, L - .66), (.15, L - .60), (.13, L - .54), (0, L - .54)]), band or head, n=48))
    for q in (1, -1): feather(q, .70, .36, vane, M @ mat4((0, -L + .42, .03), (0, 0, 0)))
    for y in (-L + .82, -L + .06): T(lathe(soft([(0, y - .05), (.118, y - .05), (.126, y), (.118, y + .05), (0, y + .05)]), band or head, n=48))
