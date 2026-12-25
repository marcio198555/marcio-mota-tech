"""Blender (Cycles) studio for the toys. Run with /home/claude/blender/venv/bin/python."""
import bpy, math, numpy as np, os
def lin(c):
    r = np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return tuple(np.where(r <= .04045, r / 12.92, ((r + .055) / 1.055) ** 2.4))
def reset(w=540, h=960, spp=32, threads=0, clear=False):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 4; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transmission_bounces = 3; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; s.render.use_persistent_data = True
    if threads: s.render.threads_mode = 'FIXED'; s.render.threads = threads
    s.render.resolution_x, s.render.resolution_y, s.render.film_transparent = w, h, clear; s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.look = 'None'; s.render.image_settings.file_format = 'PNG'; return s
TALL = False; NIGHT = os.environ.get('LIGHT', 'day') == 'night'
def pick(day, night): return night if NIGHT else day
def tall(spp=24):
    """Picture for phones: 1080 x 2160 at Q=1 (1:2). Lenses keep the width they have in a 9:16 picture; there is more to see above and below."""
    global TALL; TALL = True; q = float(os.environ.get('Q', 1)); return reset(int(round(1080 * q)), int(round(2160 * q)), int(os.environ.get('SPP', spp)))
def world(top='#BFD0FF', low='#6E78B8', power=.9):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; n = t.nodes; bg = n['Background']; tc = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeValToRGB'); mp = n.new('ShaderNodeMapRange'); mp.inputs[1].default_value = -1
    t.links.new(tc.outputs['Generated'], sp.inputs[0]); t.links.new(sp.outputs['Z'], mp.inputs[0]); t.links.new(mp.outputs[0], r.inputs[0]); r.color_ramp.elements[0].color = (*lin(low), 1); r.color_ramp.elements[1].color = (*lin(top), 1); t.links.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = power
MATS = {}
def clay(kind='clay', bump=.35):
    key = f'{kind}'; m = bpy.data.materials.get(key)
    if m: return m
    m = bpy.data.materials.new(key); m.use_nodes = True; t = m.node_tree; n = t.nodes; b = n['Principled BSDF']; a = n.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; t.links.new(a.outputs[0], b.inputs['Base Color']); I = b.inputs
    if kind == 'clay':
        I['Roughness'].default_value = .46; I['Specular IOR Level'].default_value = .42; I['Subsurface Weight'].default_value = .16; I['Subsurface Radius'].default_value = (.09, .05, .035); I['Subsurface Scale'].default_value = 1; I['Coat Weight'].default_value = .10; I['Coat Roughness'].default_value = .28
        tc = n.new('ShaderNodeTexCoord'); n1 = n.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 26; n1.inputs['Detail'].default_value = 3; n2 = n.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 5; mx = n.new('ShaderNodeMath'); mx.operation = 'MULTIPLY_ADD'; mx.inputs[1].default_value = .35; bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .02
        for q in (n1, n2): t.links.new(tc.outputs['Object'], q.inputs['Vector'])
        t.links.new(n1.outputs[0], mx.inputs[0]); t.links.new(n2.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], I['Normal'])
    elif kind == 'gloss': I['Roughness'].default_value = .12; I['Coat Weight'].default_value = .6; I['Coat Roughness'].default_value = .03
    elif kind == 'light': I['Roughness'].default_value = .3; t.links.new(a.outputs[0], I['Emission Color']); I['Emission Strength'].default_value = .75
    elif kind == 'sea': I['Roughness'].default_value = .20; I['Coat Weight'].default_value = .55; I['Coat Roughness'].default_value = .08; I['Subsurface Weight'].default_value = .12; I['Subsurface Radius'].default_value = (.05, .12, .12); I['Subsurface Scale'].default_value = 1
    elif kind == 'glass': I['Roughness'].default_value = .08; I['Coat Weight'].default_value = 1; I['Specular IOR Level'].default_value = .8
    elif kind == 'metal': I['Roughness'].default_value = .30; I['Metallic'].default_value = .55; I['Coat Weight'].default_value = .5; I['Coat Roughness'].default_value = .15
    return m
def _swap(v): return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)          # game axes (y up) to Blender axes (z up)
def add(r, name, bump=.35):
    """One Blender object per toy; materials by face."""
    me = bpy.data.meshes.new(name); v, t = _swap(r['v']).astype('f4'), r['t'].astype('i4'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(len(t) * 3); me.loops.foreach_set('vertex_index', t.ravel()); me.polygons.add(len(t)); me.polygons.foreach_set('loop_start', np.arange(0, len(t) * 3, 3, dtype='i4'))
    kinds = ['clay', 'gloss', 'light', 'glass', 'metal']; used = sorted(set(r['m'].tolist())); [me.materials.append(clay(kinds[u], bump)) for u in used]; lut = np.zeros(8, 'i4'); lut[used] = range(len(used)); me.polygons.foreach_set('material_index', lut[r['m'][t[:, 0]]]); me.polygons.foreach_set('use_smooth', np.ones(len(t), bool))
    c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.hstack([r['c'], np.ones((len(v), 1), 'f4')]).astype('f4').ravel()); me.update(calc_edges=True); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def move(o, v):
    o.data.vertices.foreach_set('co', _swap(v).astype('f4').ravel()); o.data.update()
def grid(name, xs, ys, z, rgb, kind='sea'):
    """A height sheet (Blender axes): z and rgb are arrays [y][x]. Update it with sheet(o, z, rgb)."""
    X, Y = np.meshgrid(xs, ys); n, m = len(xs), len(ys); a = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)[None]).ravel(); q = np.stack([a, a + 1, a + n + 1, a + n], 1).astype('i4'); me = bpy.data.meshes.new(name); me.vertices.add(n * m); me.loops.add(len(q) * 4); me.loops.foreach_set('vertex_index', q.ravel()); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start', np.arange(0, len(q) * 4, 4, dtype='i4')); me.polygons.foreach_set('use_smooth', np.ones(len(q), bool)); me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); me.materials.append(clay(kind)); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o['nx'] = n; o['X'] = X.ravel().tolist() if False else 0; GR[name] = (X, Y); sheet(o, z, rgb); me.update(calc_edges=True); return o
GR = {}
def sheet(o, z, rgb):
    X, Y = GR[o.name]; o.data.vertices.foreach_set('co', np.stack([X, Y, z], -1).astype('f4').ravel()); o.data.color_attributes['Col'].data.foreach_set('color', np.concatenate([rgb, np.ones((*z.shape, 1))], -1).astype('f4').ravel()); o.data.update()
def area(p, look, size, power, color='#FFFFFF'):
    d = bpy.data.lights.new('a', 'AREA'); d.energy, d.size, d.color = power, size, lin(color); o = bpy.data.objects.new('a', d); bpy.context.collection.objects.link(o); o.location = p; aim(o, look); return o
def aim(o, look):
    from mathutils import Vector; o.rotation_euler = (Vector(look) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler()
def camera(p, look, lens=70, fstop=0, focus=None):
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = p; aim(o, look); bpy.context.scene.camera = o
    if TALL: c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 20.25
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = focus or (np.linalg.norm(np.array(p) - np.array(look)))
    return o
def floor(color='#7C6BF0', y=0, size=30, wall=6, rough=.7):
    import bmesh; me = bpy.data.meshes.new('floor'); bm = bmesh.new(); prof = [(-size, 0)] + [(wall - 2.2 + 2.2 * math.sin(a), 2.2 - 2.2 * math.cos(a)) for a in np.linspace(0, math.pi / 2, 24)] + [(wall, size)]
    rows = [[bm.verts.new((x, q[0], q[1])) for x in (-size, size)] for q in prof]; [bm.faces.new((a[0], a[1], b[1], b[0])) for a, b in zip(rows, rows[1:])]; bm.to_mesh(me); bm.free(); [setattr(f, 'use_smooth', True) for f in me.polygons]
    m = bpy.data.materials.new('floor'); m.use_nodes = True; I = m.node_tree.nodes['Principled BSDF'].inputs; I['Base Color'].default_value = (*lin(color), 1); I['Roughness'].default_value = rough; I['Specular IOR Level'].default_value = .2; me.materials.append(m); o = bpy.data.objects.new('floor', me); bpy.context.collection.objects.link(o); o.location.z = y; return o
def studio_light(scale=1, warm='#FFF1DE', cool='#A9BCFF'):
    area((-3.2, -4.2, 5.0), (0, 0, .9), 3.2, 430 * scale, warm); area((4.6, -2.6, 2.6), (0, 0, .8), 3.5, 95 * scale, cool); area((2.6, 3.6, 4.2), (0, 0, 1), 2.2, 330 * scale, '#FFFFFF')
def shoot(path, scene=None):
    s = scene or bpy.context.scene; s.render.filepath = path; bpy.ops.render.render(write_still=True)
def depth(path, near, far, w=360, h=720):
    """Grey picture of the distance (white = near, black = far) of the present frame, for the depth effect in the game."""
    s = bpy.context.scene; m = bpy.data.materials.new('depth'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; cd, iv, mr, em, ou = N('ShaderNodeCameraData'), N('ShaderNodeMath'), N('ShaderNodeMapRange'), N('ShaderNodeEmission'), N('ShaderNodeOutputMaterial')
    iv.operation = 'DIVIDE'; iv.inputs[0].default_value = 1; t.links.new(cd.outputs['View Z Depth'], iv.inputs[1]); mr.inputs['From Min'].default_value = 1 / far; mr.inputs['From Max'].default_value = 1 / near; t.links.new(iv.outputs[0], mr.inputs['Value']); t.links.new(mr.outputs[0], em.inputs['Color']); t.links.new(em.outputs[0], ou.inputs['Surface'])
    r, v, c, L = s.render, s.view_settings, s.cycles, s.view_layers[0]; cam = s.camera.data; old = (r.resolution_x, r.resolution_y, r.filepath, v.view_transform, c.samples, c.use_denoising, s.world, cam.dof.use_dof)
    L.material_override = m; r.resolution_x, r.resolution_y, r.filepath, v.view_transform, c.samples, c.use_denoising, s.world, cam.dof.use_dof = w, h, path, 'Raw', 8, False, None, False; bpy.ops.render.render(write_still=True)
    L.material_override = None; r.resolution_x, r.resolution_y, r.filepath, v.view_transform, c.samples, c.use_denoising, s.world, cam.dof.use_dof = old
