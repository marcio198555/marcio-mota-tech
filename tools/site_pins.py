"""Pictures for Pinterest, 1000 x 1500: the sheets to print, a coloured board, a hard board, in the six languages of these pages.
All words come from site/puzzle-texts.json.

    python3 tools/site_pins.py OUT_FOLDER        writes <code>-<kind>.jpg and pins.json (title, description, link, words for the blind)
"""
import colorsys
import html
import json
import re
import subprocess
import sys
import tempfile
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = ROOT / 'site', Path(sys.argv[1])
data = json.loads((SITE / 'puzzle-texts.json').read_text(encoding='utf-8'))
boards = json.loads((SITE / 'puzzles.json').read_text(encoding='utf-8'))
base = json.loads((SITE / 'config.json').read_text(encoding='utf-8'))['base']
e = html.escape
uri = lambda p: (ROOT / p).as_uri()


def drawn(jobs):
    with tempfile.TemporaryDirectory() as tmp:
        tool = Path(tmp) / 'cli.js'
        subprocess.run([str(ROOT / 'game/node_modules/.bin/esbuild'), str(SITE / 'boards-cli.ts'), '--bundle', '--platform=node', f'--outfile={tool}', '--log-level=error'], check=True)
        return json.loads(subprocess.run(['node', str(tool)], input=json.dumps(jobs).encode(), stdout=subprocess.PIPE, check=True).stdout)


STOPS = ('#FFD23F', '#FF9A1F', '#FF5D3B', '#F0386B', '#B23AC8', '#6A55F2', '#2F8BF0', '#17B7C4', '#2EBD6B', '#9CCB2F')


def shade(k, n):
    """The colour of round k of n, along the rainbow above."""
    x = 0 if n < 2 else (k - 1) / (n - 1) * (len(STOPS) - 1)
    i = min(int(x), len(STOPS) - 2)
    a, b = ([int(STOPS[j][q:q + 2], 16) for q in (1, 3, 5)] for j in (i, i + 1))
    return '#%02x%02x%02x' % tuple(round(p + (q - p) * (x - i)) for p, q in zip(a, b))


def coloured(board):
    """A solved sheet, one colour for each round: like the finished page of somebody with ten pencils."""
    svg = drawn([{'kind': 'answer', 'b': board, 'title': ''}])[0]
    deep = max(a[2] for a in board['a'])
    # every arrow draws: dark body, dark head, coloured body, coloured head, circle, number
    piece = re.compile(r'(<path d="[^"]*" fill="none" stroke=")([^"]+)(" stroke-width="4\.9"/><path d="[^"]*" fill=")([^"]+)(" stroke=")([^"]+)(")')
    turn = iter(board['a'])
    return piece.sub(lambda m: (lambda c: m[1] + c + m[3] + c + m[5] + c + m[7])(shade(next(turn)[2], deep)), svg)


CSS = f'''
@font-face{{font-family:Head;font-weight:400 800;src:url({uri("tools/film/fonts/Baloo2.ttf")})}}
*{{box-sizing:border-box;margin:0}}body{{width:1000px;height:1500px;overflow:hidden;position:relative;font:800 40px/1.08 Head;color:#fff}}
.paper,.b svg{{stroke-linecap:round;stroke-linejoin:round;display:block}}.paper text{{fill:#15151c;font:800 5.4px/1 Head;text-anchor:middle}}
.b svg{{border:14px solid #fff;border-radius:54px;background:#f4f8ff;box-shadow:0 30px 70px rgba(4,8,40,.5)}}
.dot{{fill:#cfdcf0;stroke:none}}.hit{{stroke:none;fill:none}}.sh{{stroke:#16245c;stroke-width:4.9;opacity:.17;fill:none}}.hs{{fill:#16245c;stroke:#16245c;stroke-width:1.9;opacity:.17}}
.b .b{{fill:none}}.ar .b{{stroke:var(--c);stroke-width:4.5;fill:none}}.hi{{stroke:#fff;stroke-width:1;opacity:.42;fill:none}}.t{{fill:var(--c);stroke:#fff;stroke-width:.7}}.h{{fill:var(--c);stroke:var(--c);stroke-width:1.7}}
h1{{font-weight:800;line-height:.98;letter-spacing:-.01em;white-space:pre-line}}
.sub{{font-weight:700;font-size:40px;line-height:1.2}}
.tag{{display:inline-block;padding:12px 30px 8px;border-radius:40px;background:#FFD23F;color:#1b2160;font-size:42px;line-height:1.1}}
.end{{position:absolute;left:0;right:0;bottom:0;height:128px;background:#1b2160;display:flex;align-items:center;gap:30px;padding:0 48px}}
.end img{{height:78px}}.end span{{margin-left:auto;font-size:31px;font-weight:700}}
'''


def hard_svgs():
    svg = drawn([{'kind': 'play', 'b': boards['hard'][2], 'arrow': '', 'title': ''}])[0]
    return svg


def scenes(code, play, colour):
    t = data['texts'][code]
    path = lambda k: base.split('//')[1].rstrip('/') + data['paths'][code][k].rstrip('/')
    end = lambda k: f'<div class="end"><img src="{uri("game/assets/ui/logo.webp")}"><span>{path(k)}</span></div>'
    toy = lambda k, w, x, y, turn=0: f'<img src="{uri(f"site/static/img/toys/{k}.webp")}" style="position:absolute;width:{w}px;left:{x}px;top:{y}px;transform:rotate({turn}deg);filter:drop-shadow(0 14px 16px rgba(20,60,30,.35))">'
    sheet = lambda k, x, y, turn: f'<img src="{uri(f"site/static/img/print/{code}-{k}.webp")}" style="position:absolute;width:520px;left:{x}px;top:{y}px;transform:rotate({turn}deg);border-radius:10px;box-shadow:0 26px 60px rgba(10,30,80,.42)">'
    hill = '<svg style="position:absolute;left:0;bottom:0;width:1000px;height:560px" viewBox="0 0 210 60" preserveAspectRatio="none"><path d="M0 14C38 2 70 4 104 13S172 26 210 9V60H0Z" fill="#8fd36b"/><path d="M0 30C50 18 90 28 130 33S190 34 210 28V60H0Z" fill="#7cc656"/></svg>'
    size = lambda text, big, room: min(big, int(room / max(len(v) for v in text.split('\n')) / .5))
    x, h = t['print'], t['hard']
    title = lambda text, big, room=900: f'<h1 style="font-size:{size(text, big, room)}px;text-shadow:0 5px 0 rgba(20,50,110,.28)">{e(text)}</h1>'
    a = (f'<div style="position:absolute;inset:0;background:linear-gradient(#2f8fd0,#8ed4f0 62%,#c6ecf8)"></div>{hill}<div style="position:absolute;left:50px;right:50px;top:56px">{title(x["h1"], 112)}</div>'
         + sheet(5, 430, 560, 9) + sheet(3, 250, 540, 1) + sheet(1, 50, 570, -8) + toy('panda', 250, 30, 1130) + toy('fox', 230, 735, 1140, 4)
         + f'<div style="position:absolute;left:50px;top:352px"><div class="tag">{e(t["links"]["print"][1])}</div><div class="tag" style="margin-left:14px;background:#fff">PDF</div></div>' + end('print'))
    use = x['uses'][0]
    b = (f'<div style="position:absolute;inset:0;background:#FFF6E4"></div><div style="position:absolute;left:60px;right:60px;top:58px;color:#1b2160"><h1 style="font-size:{size(use[0], 118, 880)}px">{e(use[0])}</h1><p class="sub" style="margin-top:18px;color:#474d80">{e(use[1])}</p></div>'
         f'<div style="position:absolute;left:76px;top:442px;width:848px;padding:20px;background:#fff;border-radius:18px;box-shadow:0 24px 60px rgba(60,40,10,.2)">{re.sub("<svg ", "<svg width=808 ", colour, count=1)}</div>' + end('print'))
    c = (f'<div style="position:absolute;inset:0;background:linear-gradient(#141a4d,#34236f 70%,#59307f)"></div><div style="position:absolute;left:56px;right:56px;top:58px">{title(h["h1"], 128, 880)}<p class="sub" style="margin-top:22px;color:#dfe3ff">{e(h["intro"].split(":")[0].split(". ")[0].rstrip(" .") + ".")}</p></div>'
         f'<div class="b" style="position:absolute;left:0;right:0;top:500px;display:grid;justify-items:center">{re.sub("<svg ", "<svg height=800 ", play, count=1)}</div>' + end('hard'))
    return {'print': (a, x['title'], x['description']), 'colour': (b, use[0] + ' · ' + x['h1'].replace('\n', ' '), use[1] + ' ' + x['description']), 'hard': (c, h['title'], h['description'])}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    play, colour, pins = hard_svgs(), coloured(boards['print'][9]), []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--allow-file-access-from-files'])
        page = browser.new_page(viewport={'width': 1000, 'height': 1500})
        work = OUT / 'scene.html'
        for code in data['paths']:
            for kind, (scene, title, text) in scenes(code, play, colour).items():
                work.write_text(f'<!DOCTYPE html><html lang="{code}"><meta charset="utf-8"><style>{CSS}</style>{scene}', encoding='utf-8')
                page.goto(work.as_uri())
                page.evaluate('document.fonts.ready')
                page.wait_for_timeout(150)
                Image.open(BytesIO(page.screenshot())).convert('RGB').save(OUT / f'{code}-{kind}.jpg', quality=88, optimize=True, progressive=True)
                pins.append({'code': code, 'kind': kind, 'title': title[:100], 'text': text[:500], 'link': base + data['paths'][code]['hard' if kind == 'hard' else 'print']})
        browser.close()
        work.unlink()
    (OUT / 'pins.json').write_text(json.dumps(pins, ensure_ascii=False, indent=1), encoding='utf-8')
    print(len(pins), 'pictures in', OUT)


main()
