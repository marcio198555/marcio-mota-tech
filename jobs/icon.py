"""App icon: VAR = 3 violet, 4 teal (1024 x 1024, frame 0); frame 1 = the figure alone on nothing, small enough for the round masks of Android."""
import os, sys, bpy; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import iconkit as I, studio as S
def setup(): I.make(int(os.environ.get('VAR', 4)), int(1024 * float(os.environ.get('Q', 1))), int(os.environ.get('SPP', 160)))
def frame(i):
    if i != 1: return
    s = bpy.context.scene; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; s.camera.data.lens *= .66
    for o in bpy.data.objects:
        if o.name.startswith('floor'): o.hide_render = True
