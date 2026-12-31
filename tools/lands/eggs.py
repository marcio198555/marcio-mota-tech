"""Places for an egg (5.0: the way in 3D) in the lands of the races: level ground, nothing that grows in it, in space a floor of its own.
The game finds them in the head of the circuit (info.eggs: x, y of the ground, z, the way the camera looks in degrees, units of the land for one of the egg);
what the egg is made of there: SKIN in game/src/egg-land.ts. To look for others: views from the camera of the egg are 7.25 sizes away and 2.9 high."""
import numpy as np, math
from circuit import V3, S_
EGGS = {
    'beach': [(40, 35, 240, .7), (40, 35, 105, .7)],            # surfboards and a palm by the sea; before the stands
    'snow': [(-50, 18.5, 128, .7), (-28, 22.5, 170, .7)],       # in the middle of the toys that skate on the lake; a chalet between pines
    'mill': [(-39.5, 32, 0, .7), (-17, -33, 225, .7)],          # in the tulips; on the field with the bales
    'sweet': [(87, 66, 315, .7), (17, 31, 120, .7)],            # the cupcake; the carousel
    'jungle': [(-3, 41, 20, .7), (-24, 4, 70, .7)],             # the stairs of the temple; its gate
    'canyon': [(-17.5, -8.5, 45, .7), (40, -28.5, 285, .7)],    # the oasis; the arch of rock
    'city': [(-20, 40, 205, .7), (-55, 45, 130, .7)],           # the big wheel, twice
    'space': [(-14, -6, 292, .7, -2.0), (-6, 18, 54, .7, -2.0)], # below the earth; below the planet with its ring
}
def clear(C):
    """After make(), before bake(): the places are made level and empty."""
    out = []
    for at in EGGS.get(C.id, []):
        x, z, yaw, q = at[:4]; r = 2.4 * q
        if C.void:
            import t_props_space as M
            y = at[4]; C.solid(M.platform(4.6 * q), x, z, 1, yaw, y=y - 1); C.lamp(x - 1.2, y + 4.2, z + 2.0, 230, '#FFE6C8', reach=10)      # (its upper side is at 0 of the model)
        else:
            a = np.arange(0, 6.28, .4); g = C.height(np.concatenate([[x], x + r * .5 * np.cos(a), x + r * np.cos(a)]), np.concatenate([[z], z + r * .5 * np.sin(a), z + r * np.sin(a)])); y = float(np.median(g))
            C.pads.append((x, z, np.array((1., 0.)), np.array((0., 1.)), 2.7 * q, 2.7 * q, y, 3.4 * q)); y = C.gr(x, z)
        d = np.array((math.sin(math.radians(yaw)), -math.cos(math.radians(yaw)))); keep = []; gone = 0
        for k in C.copies:
            if not k.get('ride'):
                p = np.array((k['p'][0] - x, k['p'][2] - z)); t = -(p @ d); s = abs(p @ np.array((-d[1], d[0]))); w = C.props[k['name']].foot() * k['q'] * .8
                if np.hypot(*p) < r * .95 + w or (0 < t < 8.2 * q and s < .9 * q + w and t > 3.6 * q): gone += 1; continue      # (in the clearing, or right before the eye)
            keep.append(k)
        if getattr(C, 'bare', None) is not None: C.bare.append((x, z, r * .95)); C.bare += [(x - d[0] * k, z - d[1] * k, .9 * q) for k in np.arange(3.6 * q, 8.2 * q, .5)]      # (no high grass there)
        C.copies[:] = keep; out.append([round(float(v), 3) for v in (x, y, z, yaw, q)]); print(f'  egg in {C.id}: at ({x}, {y:.2f}, {z}), {gone} plants gone')
    C.info['eggs'] = out; return C
