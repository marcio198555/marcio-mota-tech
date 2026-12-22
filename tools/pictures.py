"""Pixel pictures of the album: checks tools/pictures.txt and writes game/src/pictures-data.ts.

Usage: python3 tools/pictures.py                      check the art and write the data file
       python3 tools/pictures.py sheet [out.png]      contact sheet on the night and day board colours
       python3 tools/pictures.py draft EMOJI [16x20]  first draft of a new picture from the Noto Emoji font,
                                                      as text in the shared palette, to be redrawn by hand

The pictures are redrawn by hand after shapes of Noto Emoji (c) Google, Apache License 2.0 (see NOTICE).
After a change of shape, run `npx tsx ../tools/picture-seeds.ts` in the game folder: it picks the best board again.
"""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'tools', 'pictures.txt')
OUT = os.path.join(ROOT, 'game', 'src', 'pictures-data.ts')
MAX_W, MAX_H = 16, 20
ALBUM = 60


def load(path=ART):
    """Returns (palette {letter: '#RRGGBB'}, [(key, rows, in_album)]) and stops on any mistake in the file."""
    pal, pics, cur, reserve, errors = {}, [], None, False, []
    for no, ln in enumerate(open(path, encoding='utf-8'), 1):
        ln = ln.rstrip('\n')
        if ln.startswith('#') or not ln.strip():
            reserve = reserve or ln.strip() == '# reserve'
        elif ln[0] == '=':
            k, v = ln[1:].split()[:2]
            pal[k] = v
        elif ln[0] == '@':
            key, mode = ln[1:].split()
            cur = {'key': key, 'mode': mode, 'rows': [], 'fix': [], 'album': not reserve}
            pics.append(cur)
        elif ln[0] == '+':
            cur['fix'] += [t.split(',') for t in ln[1:].split()]
        else:
            cur['rows'].append(ln)
    out = []
    for p in pics:
        w = len(p['rows'][0])
        if any(len(r) != w for r in p['rows']):
            errors.append(f"{p['key']}: rows of different lengths")
            continue
        g = [list({'odd': r + r[-2::-1], 'even': r + r[::-1], 'full': r}[p['mode']]) for r in p['rows']]
        for x, y, c in p['fix']:
            g[int(y)][int(x)] = c
        rows = [''.join(r) for r in g]
        while set(rows[0]) == {'.'}:
            rows.pop(0)
        while set(rows[-1]) == {'.'}:
            rows.pop()
        left = min(len(r) - len(r.lstrip('.')) for r in rows)
        right = max(len(r.rstrip('.')) for r in rows)
        rows = [r[left:right] for r in rows]
        errors += check(p['key'], rows, pal)
        out.append((p['key'], rows, p['album']))
    if len({k for k, _, _ in out}) != len(out):
        errors.append('a key is used twice')
    if sum(1 for _, _, a in out if a) != ALBUM:
        errors.append(f'the album must have {ALBUM} pictures')
    if errors:
        sys.exit('\n'.join(errors))
    return pal, out


def check(key, rows, pal):
    w, h, bad = len(rows[0]), len(rows), []
    if w > MAX_W or h > MAX_H:
        bad.append(f'{key}: {w}x{h} is too big')
    cells = {(x, y) for y in range(h) for x in range(w) if rows[y][x] != '.'}
    unknown = {rows[y][x] for x, y in cells} - set(pal)
    if unknown:
        bad.append(f'{key}: unknown colours {unknown}')
    # Every cell must be reachable from its neighbours: an arrow needs at least two cells.
    todo = set(cells)
    while todo:
        stack, size = [todo.pop()], 1
        while stack:
            x, y = stack.pop()
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q in todo:
                    todo.remove(q)
                    stack.append(q)
                    size += 1
        if size < 2:
            bad.append(f'{key}: a lonely cell')
    return bad


def build():
    pal, pics = load()
    pack = lambda rows: '/'.join(r.rstrip('.') for r in rows)
    lines = [
        '// Made by tools/pictures.py from tools/pictures.txt (pictures drawn by hand): do not edit here.',
        '// Picture shapes based on Noto Emoji (c) Google, Apache License 2.0 (see NOTICE).',
        '',
        '/** The shared palette: one letter per colour. */',
        'export const PICTURE_COLORS: Readonly<Record<string, string>> = {',
        '  ' + ', '.join(f"{k}: '{v}'" for k, v in pal.items()) + ',',
        '};',
        '',
        "/** Album pictures in unlock order (id = place in the list, from 1): [key, rows from the top, separated by '/', '.' = empty]. */",
        'export const PICTURE_ROWS: readonly (readonly [string, string])[] = [',
        *[f"  ['{k}', '{pack(r)}']," for k, r, a in pics if a],
        '];',
        '',
        '/** Pictures of the home demo board, not in the album (ids -1, -2...). */',
        'export const RESERVE_ROWS: readonly (readonly [string, string])[] = [',
        *[f"  ['{k}', '{pack(r)}']," for k, r, a in pics if not a],
        '];',
        '',
    ]
    text = '\n'.join(lines)
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(text)
    print(f'{len(pics)} pictures, {len(text) / 1024:.1f} kB -> {os.path.relpath(OUT, ROOT)}')


def rgb(hexa):
    return tuple(int(hexa[i:i + 2], 16) for i in (1, 3, 5))


def sheet(out):
    from PIL import Image, ImageDraw
    pal, pics = load()
    s, small, pad, cols = 11, 4, 8, 6
    cw, ch = MAX_W * s + 2 * pad, MAX_H * s + 90
    rows_n = -(-len(pics) // cols)
    im = Image.new('RGB', (cols * cw * 2, rows_n * ch), '#101426')
    d = ImageDraw.Draw(im)
    for i, (key, rows, album) in enumerate(pics):
        for k, bg in enumerate(('#121A2E', '#E3E8F4')):
            ox, oy = (i % cols) * cw * 2 + k * cw, (i // cols) * ch
            d.rectangle((ox, oy, ox + cw, oy + ch), fill=bg)
            w, h = len(rows[0]), len(rows)
            for size, x0, y0 in ((s, ox + (cw - w * s) // 2, oy + pad), (small, ox + (cw - w * small) // 2, oy + ch - h * small - 4)):
                for y, r in enumerate(rows):
                    for x, c in enumerate(r):
                        if c != '.':
                            d.rectangle((x0 + x * size, y0 + y * size, x0 + x * size + size - 1, y0 + y * size + size - 1), fill=rgb(pal[c]))
            d.text((ox + 4, oy + ch - 14), f'{i + 1 if album else "-"} {key}' if not k else f'{w}x{h}', fill='#8899BB')
    im.save(out)
    print(out, im.size)


def draft(emoji, size):
    """Dominant palette colour of each cell of the emoji. Good for the outline, always to be redrawn."""
    import io
    from PIL import Image
    from playwright.sync_api import sync_playwright
    pal, _ = load()
    mw, mh = (int(v) for v in size.split('x'))
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        p = b.new_page(viewport={'width': 640, 'height': 640})
        p.set_content(f"<body style='margin:0'><div style='width:640px;height:640px;display:grid;place-items:center;font:480px \"Noto Color Emoji\"'>{emoji}</div>")
        im = Image.open(io.BytesIO(p.screenshot(omit_background=True))).convert('RGBA')
        b.close()
    im = im.crop(im.getchannel('A').getbbox())
    k = min(mw / im.width, mh / im.height)
    gw, gh, q = max(1, round(im.width * k)), max(1, round(im.height * k)), 8
    im = im.resize((gw * q, gh * q))
    cols = {c: rgb(v) for c, v in pal.items()}
    near = {}
    for y in range(gh):
        row = ''
        for x in range(gw):
            votes, solid = {}, 0
            for j in range(q):
                for i in range(q):
                    px = im.getpixel((x * q + i, y * q + j))
                    if px[3] < 150:
                        continue
                    solid += 1
                    c = near.get(px[:3]) or near.setdefault(px[:3], min(cols, key=lambda n: sum((a - b) ** 2 for a, b in zip(cols[n], px[:3]))))
                    votes[c] = votes.get(c, 0) + 1
            row += max(votes, key=votes.get) if solid >= q * q * 0.45 else '.'
        print(row)


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'build'
    if cmd == 'sheet':
        sheet(sys.argv[2] if len(sys.argv) > 2 else 'pictures.png')
    elif cmd == 'draft':
        draft(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else '16x20')
    else:
        build()
