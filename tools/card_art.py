"""3.0: the pictures that messengers show for a musical card (site/static/img/cards/<occasion>.jpg, 1200 x 630; what
matters stands in the square in the middle, because many of them cut one out). Made of the game's own things: its
landscapes, its toys in real 3D (toy-show.ts, in the light of the landscape), the letters and the fireworks of
game/src/card-fx.ts. No text, only the year on the New Year one.

Usage: python3 tools/card_art.py [year] [sheet.jpg]     (npm ci in the game folder first; a few minutes without a graphics chip)
"""
import http.server
import pathlib
import subprocess
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
GAME = ROOT / 'game'
OUT = ROOT / 'site/static/img/cards'
YEAR = sys.argv[1] if len(sys.argv) > 1 else '2027'

#: occasion: landscape, how far down it is cut, colours of the wrapping paper and of its ribbon (as in cards.css), toys: key, middle x, foot y, size
SCENES = {
    'newyear': ('newyear', 0.93, ('hue-rotate(52deg) saturate(1.05)', 'hue-rotate(78deg) saturate(1.5) brightness(1.22)'),
                [('unicorn', 118, 590, 290), ('rocket', 1086, 578, 300), ('snowman', 822, 606, 384), ('penguin', 384, 608, 396), ('gift', 604, 616, 296)]),
    'birthday': ('candy', 0.93, ('hue-rotate(0deg)', 'hue-rotate(0deg)'),
                 [('icecream', 118, 580, 300), ('unicorn', 1086, 584, 310), ('cupcake', 850, 604, 316), ('teddy', 352, 608, 400), ('cake', 606, 614, 540)]),
    'thinking': ('blossom', 0.93, ('hue-rotate(128deg) brightness(1.04)', 'hue-rotate(78deg) saturate(1.4) brightness(1.26)'),
                 [('rose', 118, 590, 280), ('owl', 1086, 584, 290), ('koala', 850, 608, 326), ('teddy', 350, 608, 388), ('heart', 606, 604, 460)]),
    'thanks': ('meadow-day', 0.79, ('hue-rotate(190deg) saturate(1.1) brightness(1.12)', 'hue-rotate(190deg) saturate(.95) brightness(1.1)'),
               [('strawberry', 116, 590, 284), ('tulip', 1086, 590, 300), ('bee', 852, 452, 300), ('dogface', 362, 608, 390), ('gift', 850, 620, 226), ('sunflower', 606, 612, 520)]),
    'luck': ('rainbow-day', 0.93, ('hue-rotate(-82deg) brightness(1.06)', 'hue-rotate(80deg) saturate(1.5) brightness(1.24)'),
             [('frog', 118, 592, 300), ('lion', 1086, 592, 312), ('trophy', 848, 608, 350), ('ladybug', 360, 606, 320), ('clover', 606, 612, 500)]),
}

PAGE = """<!DOCTYPE html><meta charset="utf-8"><style>
html,body{margin:0;background:#101430} #s{position:relative;width:1200px;height:630px;overflow:hidden}
#s>*{position:absolute} .land{left:0;width:1200px} canvas.sky{left:0;top:0;width:1200px;height:630px}
.toy{filter:drop-shadow(0 10px 9px rgba(6,8,30,.38))} .foot{height:30px;border-radius:50%;background:radial-gradient(closest-side,rgba(6,8,30,.6),transparent)}
.veil{inset:0;background:linear-gradient(180deg,rgba(4,6,20,.14),transparent 40%)}</style><div id="s"></div>"""

DRAW = """async ([occasion, world, cut, paper, toys, year]) => {
  const s = document.getElementById('s'); s.textContent = '';
  const put = (tag, css, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; Object.assign(e.style, css); s.append(e); return e; };
  const img = async (src, css, cls) => { const i = put('img', css, cls); i.src = src; await i.decode(); return i; };
  const land = await img(`/game/assets/worlds/${world}.webp`, {}, 'land');
  land.style.top = Math.round(630 - 2400 * cut) + 'px';
  put('div', {}, 'veil');
  const sky = put('canvas', {}, 'sky');
  const fx = new CardArt.Sky(sky, occasion, true);
  if (occasion === 'newyear') {
    const digits = CardArt.yearLetters(Number(year), 1000);
    const c = put('div', { left: '304px', top: '20px', width: '592px', height: '250px', overflow: 'hidden' });
    c.append(digits); Object.assign(digits.style, { position: 'absolute', left: 0, width: '592px', height: '592px', top: (125 - 296) + 'px' });
  }
  for (const [key, x, y, size] of toys) {
    put('div', { left: x - size * .4 + 'px', top: y - 17 + 'px', width: size * .8 + 'px' }, 'foot');
    const at = { left: x - size / 2 + 'px', top: y - size * .965 + 'px', width: size + 'px' };
    if (key !== 'gift') { const c = await CardArt.toy(key, size * 2, `assets/worlds/${world}.webp`, !world.endsWith('-day'), (600 - x) / 1500); c.className = 'toy'; Object.assign(c.style, at); s.append(c); continue; }
    await img(`/game/assets/pics/gift.webp`, { ...at, filter: `${paper[0]} drop-shadow(0 10px 9px rgba(6,8,30,.38))` });
    await img(`/game/assets/pics/gift.webp`, { ...at, filter: paper[1], clipPath: 'polygon(0 0, 100% 0, 100% 35%, 72% 35.2%, 67% 36.5%, 62% 38.6%, 60.2% 40%, 60.2% 100%, 39.4% 100%, 39.4% 40%, 38% 38.7%, 33% 36.6%, 28% 35.2%, 0 35%)' });
  }
  fx.picture();
}"""

ENTRY = """import { LETTERS } from '%(src)s/cards-data'; import { clayLetters, Sky as Live } from '%(src)s/card-fx';
import { ToyShow, allowAnyChip, fetchToyData, toyStage } from '%(src)s/toy-show'; import { loadScene } from '%(src)s/toy-scene';
/** A toy in the light of the landscape on a clear canvas: it has just hopped for joy and looks at us. */
export async function toy(key, size, land, night, yaw) {
  allowAnyChip(); const [data, scene] = [await fetchToyData(key), await loadScene(land, night)]; const stage = toyStage();
  while (!stage.ready(true)) await new Promise((r) => setTimeout(r, 50));
  const host = document.createElement('div'); host.style.cssText = `position:absolute;left:0;top:700px;width:${size}px;height:${size}px`; document.body.append(host);
  const show = new ToyShow(host, stage); show.stop(); stage.setLook(scene.look); stage.alpha = 0; const one = show.add(data); show.stop(); const life = one.life;
  life.face(yaw); life.look(0, 0.1, 9); life.drop(0.4); for (let i = 0; i < 46; i++) life.step(1 / 60);
  show.shot = show.frameToy({ x: 0, y: 0, w: size, h: size }, one, -1, size * 0.965); show.step(0);
  const out = document.createElement('canvas'); out.width = out.height = size; out.getContext('2d').drawImage(stage.canvas, 0, 0, size, size); show.dispose(); host.remove(); return out;
}
export function yearLetters(year, n) {
  const glyphs = [...String(year)].map((d) => LETTERS[d].split('/')); const w = glyphs.reduce((k, g) => k + g[0].length, 0) + 3; const cells = new Uint8Array(w * 7); let x0 = 0;
  glyphs.forEach((g, k) => { g.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'X') cells[y * w + x0 + x] = 1 + (k %% 2); })); x0 += g[0].length + 1; });
  return clayLetters({ w, h: 7, cells, colors: ['#FFCD38', '#FFB04A'], hd: 1 + 1.2 / w }, n);
}
export class Sky { constructor(c, o, night) { this.c = c; this.o = o; }
  picture() { const s = new Live(this.c, this.o, true); s.art(); } }
"""


def main():
    work = ROOT / 'game/dist/card-art'
    work.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    (work / 'entry.ts').write_text(ENTRY % {'src': (GAME / 'src').as_posix()})
    subprocess.run([GAME / 'node_modules/.bin/esbuild', work / 'entry.ts', '--bundle', '--format=iife', '--global-name=CardArt', '--target=es2020', f'--outfile={work}/art.js', '--log-level=warning'], check=True)
    quiet = type('Quiet', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None})
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), lambda *a, **k: quiet(*a, directory=str(ROOT), **k))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': 1200, 'height': 630})
        page.set_default_timeout(400_000)
        page.on('pageerror', lambda e: print('error in the page:', e))
        page.goto(f'http://127.0.0.1:{server.server_port}/game/package.json')  # its folder is the one of the game's assets
        page.set_content(PAGE)
        page.add_script_tag(content=(work / 'art.js').read_text())
        for occasion, (world, cut, paper, toys) in SCENES.items():
            page.evaluate(DRAW, [occasion, world, cut, paper, toys, YEAR])
            page.screenshot(path=str(OUT / f'{occasion}.jpg'), type='jpeg', quality=86)
            print(f'{occasion}: {(OUT / f"{occasion}.jpg").stat().st_size / 1000:.0f} kB')
        browser.close()
    if len(sys.argv) > 2:
        from PIL import Image
        sheet = Image.new('RGB', (1200, 5 * 320))
        for i, o in enumerate(SCENES):
            im = Image.open(OUT / f'{o}.jpg')
            sheet.paste(im.resize((600, 315)), (0, i * 320))
            sheet.paste(im.crop((285, 0, 915, 630)).resize((315, 315)), (610, i * 320))
            sheet.paste(im.crop((285, 0, 915, 630)).resize((90, 90)), (935, i * 320))
        sheet.save(sys.argv[2], quality=85)


if __name__ == '__main__':
    main()
