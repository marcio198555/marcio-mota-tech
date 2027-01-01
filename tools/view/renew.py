"""Every picture of the menus in which a character or a car can be seen, and one command that renews them (after a new figure or a new car is in the game):

python3 tools/view/renew.py list            → the list: picture, who is on it, how it is made, and OLD where somebody on it is newer than the picture
python3 tools/view/renew.py OUT             → builds the game, takes everything that is OLD anew and puts it into game/assets; before | after in OUT/_renew.jpg
python3 tools/view/renew.py OUT keys=panda,lion cars=kart,gt lands=beach,mill   → these characters, cars and circuits, whatever their age
python3 tools/view/renew.py OUT only=ui/game-raft.webp,panda                    → only these pictures (a name of a file, or a character for its portrait)
More: put=0 (only take, put nothing in), build=0 (the game is built already).

All pictures are taken out of the game itself, so they always show it as it is. The moment of a portrait is chosen by itself (the one in which the figure stands tallest,
eyes open); another one: python3 tools/view/portrait.py put OUT key=N (all moments lie side by side in OUT/key-tries.jpg).
It needs a browser and some minutes: locally through the queue, or as a job of the free machines (tools/work.todo:  renew | python3 tools/view/renew.py $OUT/renew put=0 ), then: renew.py put OUT."""
import sys, subprocess, pathlib, json, time
R = pathlib.Path(__file__).resolve().parents[2]; AS = R / 'game/assets'; T = pathlib.Path(__file__).resolve().parent
CAST = sorted(p.stem for p in (AS / 'toys').glob('*.bin')); CARS = 'kart formula gt retro buggy duck monster shark rocketcar golden'.split()
GRID = 'fox panda lion rabbit frog penguin teddy koala'.split(); LANDS = 'beach mill snow city canyon sweet jungle space reef manor castle clouds'.split()
# picture → who is on it, which cars, which circuit, the part of menupics.py that takes it, the name there, the frame that is taken
WHERE = {
    'ui/game-raft.webp': (['fox'], [], None, 'raft', 'raft', 1),
    'ui/game-little.webp': (['fox', 'rabbit', 'panda', 'teddy'], [], None, 'little', 'little', 2),
    'ui/game-seek.webp': (['fox', 'heart', 'donut', 'burger', 'crown', 'frog', 'koala', 'panda', 'catface', 'bee'], [], None, 'seek', 'seek', 3),
    'ui/isle.webp': (['fox', 'panda', 'lion', 'rabbit', 'teddy', 'penguin'], [], None, 'isle', 'isle', 0),
    'ui/isle-night.webp': (['fox', 'panda', 'lion', 'rabbit', 'teddy', 'penguin'], [], None, 'isle', 'night', 0),
    'pics/k/home.webp': (GRID, CARS[:8], 'beach', 'race', 'race', 2),
    **{f'race/{c}.webp': (['fox'], ['kart'], c, 'load', 'load-' + c, 2) for c in LANDS},
    **{f'pics/k/c-{c}.webp': ([], [], c, 'load', 'small-' + c, 0) for c in LANDS[8:]},
    **{f'pics/k/car-{c}.webp': ([], [c], None, 'cars', 'car-' + c, 0) for c in CARS},
}
# the portraits pics/KEY.webp (900) and pics/t/KEY.webp (264) stand here: home, album, page and card of a picture, win, map (the pin), garage (the row of drivers), lists and seats of the
# races, « who plays », duel and its cup, tower (the windows), missions, musical cards, collections. All of them read the same two files, so a new portrait renews all of them.
BY_HAND = {
    'android/app/src/main/res/drawable-nodpi/start_fox.webp': 'fox: python3 tools/toys/start_fox.py OUT fox=PORTRAIT.png arrow=ARROW.png, then … put OUT',
    'game/assets/worlds/*.webp': 'painted lands with their own clay animals (duck, dinosaur, robot …): the painters of the lands; then tools/land_light.py',
    'game/assets/pics/k/c-<first eight circuits>.webp': 'from the air, chosen by the builders of these lands (the four newer ones are in the list above)',
    'store/': 'icon and pictures of the shop: a decision of the owner',
}
def when(*files):
    """The hour of the last commit of a file (a file that has changed since: now)."""
    if subprocess.run(['git', '-C', str(R), 'status', '--porcelain', '--', *files], capture_output=True, text=True).stdout.strip(): return time.time()
    o = subprocess.run(['git', '-C', str(R), 'log', '-1', '--format=%ct', '--', *files], capture_output=True, text=True).stdout.strip(); return float(o or 0)
TOY = {}
def toy(k): TOY.setdefault(k, when(f'game/assets/toys/{k}.bin')); return TOY[k]
def car(k): TOY.setdefault('car ' + k, when(f'game/assets/cars/{k}.bin')); return TOY['car ' + k]
def land(k): TOY.setdefault('land ' + k, when(f'game/assets/race/{k}.bin')); return TOY['land ' + k]
def old(f): who, cars, course, *_ = WHERE[f]; t = when('game/assets/' + f); return [k for k in who if toy(k) > t] + ['car ' + c for c in cars if car(c) > t] + (['land ' + course] if course and land(course) > t else [])
def old_face(k): return toy(k) > when(f'game/assets/pics/{k}.webp')
def sh(*a): print('·', *a, flush=True); return subprocess.run([sys.executable, *map(str, a)]).returncode
def main():
    if sys.argv[1] == 'list':
        for k in CAST: print(f"{'OLD ' if old_face(k) else '    '}pics/{k}.webp, pics/t/{k}.webp   portrait")
        for f, (who, cars, course, part, *_r) in WHERE.items(): o = old(f); print(f"{'OLD ' if o else '    '}{f}   {part}: {' '.join(who)} {'+ cars' if cars else ''} {course or ''}" + (f"   (newer: {', '.join(o)})" if o else ''))
        for f, h in BY_HAND.items(): print('hand', f, ' ', h)
        return
    if sys.argv[1] == 'put': return put(pathlib.Path(sys.argv[2]))
    OUT = pathlib.Path(sys.argv[1]).resolve(); OUT.mkdir(parents=True, exist_ok=True); K = dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a); L = lambda n: [x for x in K.get(n, '').split(',') if x]
    if 'only' in K: faces, files = [x for x in L('only') if x in CAST], [x for x in L('only') if x in WHERE]
    elif L('keys') or L('cars') or L('lands'): faces = [k for k in L('keys') if k in CAST]; files = [f for f, (who, cars, course, *_r) in WHERE.items() if set(who) & set(L('keys')) or set(cars) & set(L('cars')) or course in L('lands')]
    else: faces, files = [k for k in CAST if old_face(k)], [f for f in WHERE if old(f)]
    print('portraits:', *faces); print('pictures:', *files, flush=True); (OUT / 'plan.json').write_text(json.dumps(dict(faces=faces, files=files)))
    if not faces and not files: return
    if K.get('build') != '0': subprocess.run('npm run build', shell=True, cwd=R / 'game', stdout=subprocess.DEVNULL, check=True)
    if faces: sh(T / 'portrait.py', OUT, *faces)
    parts = list(dict.fromkeys(WHERE[f][3] for f in files))
    for p in parts: more = [f"course={','.join(dict.fromkeys(WHERE[f][2] for f in files if WHERE[f][3] == p))}"] if p == 'load' else [f"cars={','.join(WHERE[f][1][0] for f in files if WHERE[f][3] == p)}"] if p == 'cars' else []; sh(T / 'menupics.py', OUT, 'parts=' + p, *more)
    if K.get('put') != '0': put(OUT)
    else:                                                                           # (a job of the free machines: only the frames that are needed go home)
        need = {f'{WHERE[f][4]}-{WHERE[f][5]}.png' for f in files} | {f'{k}-{tallest(OUT, k)}.png' for k in faces}
        for f in OUT.glob('*.png'):
            if f.name not in need: f.unlink()
def tallest(OUT, k):
    """The moment in which the figure is tallest in its square: it stands upright."""
    from PIL import Image
    H = {}
    for f in OUT.glob(f'{k}-[0-9].png'): b = Image.open(f).getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox(); H[(b[3] - b[1]) / max(1, b[2] - b[0])] = int(f.stem.split('-')[-1])
    return H[max(H)] if H else None
def put(OUT):
    from PIL import Image
    J = json.loads((OUT / 'plan.json').read_text()); P = []; keep = lambda f: Image.open(AS / f).convert('RGBA').copy() if (AS / f).exists() else None
    for k in J['faces']:
        n = tallest(OUT, k)
        if n is None: print('!! no portrait of', k); continue
        w = keep(f'pics/{k}.webp'); sh(T / 'portrait.py', 'put', OUT, f'{k}={n}'); P.append((w, keep(f'pics/{k}.webp')))
    for f in J['files']:
        name, n = WHERE[f][4:6]
        if not (OUT / f'{name}-{n}.png').exists(): print('!! not taken:', f); continue
        w = keep(f); sh(T / 'menupics.py', 'put', OUT, f'{name}={n}'); P.append((w, keep(f)))
    if not P: return
    c, W, H = 5, 380, 250; Z = Image.new('RGB', (c * W, -(-len(P) // c) * H), '#4a5a86')
    for i, pair in enumerate(P):
        for s, q in enumerate(pair):
            if q: q.thumbnail((W // 2 - 8, H - 10)); Z.paste(q, (i % c * W + s * W // 2 + 4, i // c * H + 5), q)
    Z.save(OUT / '_renew.jpg', quality=88); print(len(P), 'pictures renewed; before | after:', OUT / '_renew.jpg')
if __name__ == '__main__': main()
