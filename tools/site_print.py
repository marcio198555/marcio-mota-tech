"""4.0: the printable arrow puzzles: site/static/print/*.pdf (nine pages for A4 that fit US Letter too), one picture of each
sheet for the page (site/static/img/print) and the pictures for links to the three puzzle pages (site/static/img/og-*.jpg).
Boards from site/puzzles.json, texts from site/puzzle-texts.json, drawn by site/board.ts.

    python3 tools/site_print.py FOLDER_WITH_THE_FONTS     needs playwright (chromium), segno, pillow, pdftoppm

The fonts Baloo 2 and Nunito are under the SIL Open Font License 1.1."""
import base64
import html
import io
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import segno
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT, FONTS = ROOT / 'site', ROOT / 'site/static', Path(sys.argv[1])
ESBUILD = ROOT / 'game/node_modules/.bin/esbuild'
NAMES = {'en': 'arrow-puzzles-to-print', 'fr': 'casse-tete-fleches-a-imprimer'}
data = json.loads((SITE / 'puzzle-texts.json').read_text(encoding='utf-8'))
boards = json.loads((SITE / 'puzzles.json').read_text(encoding='utf-8'))
base = json.loads((SITE / 'config.json').read_text(encoding='utf-8'))['base']
e = html.escape


def uri_png(path):
    """WebP pictures go into the PDF as PNG."""
    buffer = io.BytesIO()
    Image.open(path).save(buffer, 'PNG')
    return 'data:image/png;base64,' + base64.b64encode(buffer.getvalue()).decode()


def drawn(jobs):
    with tempfile.TemporaryDirectory() as tmp:
        tool = Path(tmp) / 'cli.js'
        subprocess.run([str(ESBUILD), str(SITE / 'boards-cli.ts'), '--bundle', '--platform=node', f'--outfile={tool}', '--log-level=error'], check=True)
        return json.loads(subprocess.run(['node', str(tool)], input=json.dumps(jobs).encode(), stdout=subprocess.PIPE, check=True).stdout)


def cut(name, weight):
    """One weight of a variable font: Chromium then puts real letters into the PDF."""
    font = instancer.instantiateVariableFont(TTFont(FONTS / name), {'wght': weight})
    for row in font['name'].names:
        if row.nameID in (1, 4, 6, 16):
            row.string = f'{Path(name).stem}-{weight}'
    buffer = io.BytesIO()
    font.save(buffer)
    return 'data:font/ttf;base64,' + base64.b64encode(buffer.getvalue()).decode()


LOGO = uri_png(ROOT / 'game/assets/ui/logo.webp')
TOY = {k: uri_png(OUT / f'img/toys/{k}.webp') for k in ('panda', 'fox', 'penguin', 'unicorn', 'owl', 'bee', 'whale', 'rocket', 'heart', 'turtle')}
CSS = f'''
@font-face{{font-family:Head;font-weight:800;src:url({cut("Baloo2.ttf", 800)})}}
@font-face{{font-family:Body;font-weight:500;src:url({cut("Nunito.ttf", 600)})}}
@font-face{{font-family:Body;font-weight:700 800;src:url({cut("Nunito.ttf", 800)})}}
@page{{size:210mm 297mm;margin:0}}
*{{box-sizing:border-box}}
body{{margin:0;color:#15151c;font:500 11.5pt/1.4 Body;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
h1,h2,h3,b.n{{margin:0;font-family:Head;font-weight:800;line-height:1.05}}
p{{margin:0}}
.p{{position:relative;width:210mm;height:297mm;padding:17mm 15mm 0;overflow:hidden;break-after:page}}
.p:last-child{{break-after:auto}}
.paper{{display:block;stroke-linecap:round;stroke-linejoin:round}}
.paper text{{fill:#15151c;stroke:none;font:800 5.4px/1 Body;text-anchor:middle}}
.top{{display:flex;align-items:center;gap:6mm;height:13mm}}
.top img{{height:12mm}}
.top h2{{font-size:19pt}}
.top span{{margin-left:auto;width:62mm;border-bottom:.35mm solid #15151c;font-size:10.5pt;padding-bottom:.6mm}}
.rule{{margin-top:4mm;padding:2.6mm 4.5mm 2.8mm;border:.35mm solid #15151c;border-radius:4mm;font-size:10.6pt;line-height:1.36}}
.bd{{position:absolute;left:15mm;width:180mm;height:99mm}}
.bd .paper{{position:absolute;left:32mm;top:0;width:148mm;height:98mm}}
.tag{{position:absolute;left:0;top:0;display:grid;justify-items:start;gap:1.6mm;font-size:10.8pt;font-weight:700;line-height:1.3}}
.tag b.n{{display:grid;place-items:center;width:10.5mm;height:10.5mm;border-radius:50%;background:#15151c;color:#fff;font-size:17pt;padding-top:.9mm}}
.foot{{position:absolute;left:15mm;right:15mm;bottom:15mm;display:flex;align-items:center;gap:5mm;font-size:9.4pt;line-height:1.35;color:#33333d}}
.foot svg{{width:14mm;height:14mm;flex:none}}
.foot b{{color:#15151c;white-space:nowrap}}
.foot i{{margin-left:auto;font:800 12pt Head;color:#15151c}}
/* the first page */
.sky{{position:absolute;inset:0 0 auto;height:121mm;background:linear-gradient(#3f9fd9,#8ed4f0 78%,#bfe9f7)}}
.hill{{position:absolute;left:0;top:100mm;width:210mm;height:40mm}}
.cover{{position:relative;color:#fff}}
.cover img.logo{{height:21mm;filter:none}}
.cover h1{{margin-top:9mm;font-size:40pt;line-height:1;letter-spacing:-.01em}}
.cover p{{margin-top:5mm;max-width:88mm;font-size:13.5pt;font-weight:700;color:#0d2f5c}}
.toy{{position:absolute}}
.steps{{position:absolute;left:15mm;right:15mm;top:146mm;display:grid;grid-template-columns:repeat(3,1fr);gap:8mm}}
.steps .paper{{width:100%;height:50mm}}
.steps p{{margin-top:3mm;font-size:11.2pt;font-weight:700;text-align:center}}
.lead2{{position:absolute;left:15mm;right:15mm;top:216mm;font-size:12.2pt;line-height:1.45}}
.lead2 p+p{{margin-top:2.6mm}}
/* the answers */
.keys{{display:grid;grid-template-columns:1fr 1fr;gap:5mm 8mm;margin-top:7mm}}
.keys div{{height:71mm}}
.keys p{{font:800 13pt Head;margin-bottom:1mm}}
.keys .paper{{width:100%;height:63mm}}
'''


def pdf_html(code):
    t, x = data['texts'][code], data['texts'][code]['print']
    first = boards['show']
    pics = drawn([{'kind': k, 'b': b, 'title': ''} for k in ('paper', 'answer') for b in boards['print']] + [{'kind': k, 'b': first, 'title': ''} for k in ('stage1', 'stage2', 'answer')])
    plain, keys, steps = pics[:12], pics[12:24], pics[24:]
    address = base + data['paths'][code]['print']
    code_svg = segno.make(base + '/play/', error='m').svg_inline(scale=1, border=0, dark='#15151c', omitsize=True)
    foot = lambda n: f'<div class="foot">{code_svg}<div>{e(x["sheet_play"])} <b>Fletch</b><br>{e(x["sheet_foot"])} <b>{address.split("//")[1].rstrip("/")}</b></div><i>{n}</i></div>'
    hill = '<svg class="hill" viewBox="0 0 210 40" preserveAspectRatio="none"><path d="M0 14C38 2 70 4 104 13S172 26 210 9V33H0Z" fill="#8fd36b"/><path d="M0 24C50 10 90 20 130 25S190 28 210 20V40H0Z" fill="#fff"/></svg>'
    cover = (f'<div class="p"><div class="sky"></div>{hill}<div class="cover"><img class="logo" src="{LOGO}"><h1>{"<br>".join(e(v) for v in x["h1"].split(chr(10)))}</h1><p>{e(x["intro"])}</p></div>'
             f'<img class="toy" src="{TOY["panda"]}" style="width:46mm;left:150mm;top:69mm"><img class="toy" src="{TOY["fox"]}" style="width:29mm;left:119mm;top:92mm"><img class="toy" src="{TOY["bee"]}" style="width:23mm;left:166mm;top:24mm;transform:rotate(9deg)">'
             f'<div style="position:absolute;left:15mm;top:133mm"><h2 style="font-size:23pt">{e(x["how"])}</h2></div>'
             f'<div class="steps">' + ''.join(f'<div>{s}<p>{e(v)}</p></div>' for s, v in zip(steps, x['sheet_stage'])) + '</div>'
             f'<div class="lead2"><p>{e(x["sheet_how"])}</p><p>{e(x["sheet_rule"])}</p><p><b>{e(x["unique"])}</b></p></div>{foot(1)}</div>')
    pages = ''
    for k in range(6):
        level = x['levels'][k // 2]
        two = ''
        for j, top in ((0, 56), (1, 161)):
            i = 2 * k + j
            deep = max(a[2] for a in boards['print'][i]['a'])
            two += f'<div class="bd" style="top:{top}mm"><div class="tag"><b class="n">{i + 1}</b><span>{e(level)}<br>{e(re.sub("{n}", str(deep), t["rounds"]))}</span></div>{plain[i]}</div>'
        pages += f'<div class="p"><div class="top"><img src="{LOGO}"><h2>{e(x["sheet_title"])}</h2><span>{e(x["sheet_name"])}</span></div><p class="rule">{e(x["sheet_rule"])}</p>{two}{foot(k + 2)}</div>'
    for k in range(2):
        pages += (f'<div class="p"><div class="top"><img src="{LOGO}"><h2>{e(x["sheet_answers"])}</h2></div><div class="keys">'
                  + ''.join(f'<div><p>{i + 1}</p>{keys[i]}</div>' for i in range(6 * k, 6 * k + 6)) + f'</div>{foot(k + 8)}</div>')
    return f'<!DOCTYPE html><html lang="{code}"><meta charset="utf-8"><title>{e(x["title"])}</title><style>{CSS}</style>{cover}{pages}</html>'


def links(browser):
    """Pictures for links to the pages, 1200 x 630: no words, so that one picture serves every language."""
    sky = 'position:relative;width:1200px;height:630px;overflow:hidden;background:linear-gradient(#3f9fd9,#8ed4f0 72%,#c6ecf8)'
    hill = '<svg style="position:absolute;left:0;bottom:0;width:1200px;height:210px" viewBox="0 0 210 40" preserveAspectRatio="none"><path d="M0 14C38 2 70 4 104 13S172 26 210 9V40H0Z" fill="#8fd36b"/><path d="M0 26C50 14 90 24 130 29S190 30 210 24V40H0Z" fill="#6cbf4c"/></svg>'
    shadow = 'filter:drop-shadow(0 14px 16px rgba(20,60,30,.35))'
    toy = lambda k, w, x, y, turn=0: f'<img src="{TOY[k]}" style="position:absolute;width:{w}px;left:{x}px;top:{y}px;transform:rotate({turn}deg);{shadow}">'
    logo = f'<img src="{LOGO}" style="position:absolute;left:56px;top:46px;height:112px">'
    sheet = lambda k, x, y, turn: f'<img src="{uri_png(OUT / f"img/print/en-{k}.webp")}" style="position:absolute;width:330px;left:{x}px;top:{y}px;transform:rotate({turn}deg);border-radius:8px;box-shadow:0 26px 50px rgba(10,30,80,.4)">'
    board = lambda b, x, y, h, turn: f'<div class="b" style="position:absolute;left:{x}px;top:{y}px;transform:rotate({turn}deg)">{re.sub("<svg ", f"<svg height={h} ", b, count=1)}</div>'
    css = (f'<style>body{{margin:0}}.paper,.b svg{{stroke-linecap:round;stroke-linejoin:round}}.b svg{{display:block;border:12px solid #fff;border-radius:46px;background:#f4f8ff;box-shadow:0 26px 60px rgba(10,30,80,.4)}}'
           '.dot{fill:#cfdcf0;stroke:none}.hit{stroke:none;fill:none}.sh{stroke:#16245c;stroke-width:4.9;opacity:.17;fill:none}.hs{fill:#16245c;stroke:#16245c;stroke-width:1.9;opacity:.17}.b{fill:none}.ar .b{stroke:var(--c);stroke-width:4.5;fill:none}.hi{stroke:#fff;stroke-width:1;opacity:.42;fill:none}.t{fill:var(--c);stroke:#fff;stroke-width:.7}.h{fill:var(--c);stroke:var(--c);stroke-width:1.7}</style>')
    play = drawn([{'kind': 'play', 'b': b, 'arrow': '', 'title': ''} for b in (boards['hard'][0], boards['hard'][2], boards['hard'][1], boards['print'][5])])
    scenes = {
        'print': logo + sheet(5, 830, 70, 9) + sheet(3, 600, 95, -2) + sheet(1, 365, 70, -10) + toy('panda', 250, 60, 340) + toy('heart', 130, 1040, 480, 10),
        'daily': logo + board(play[0], 560, 60, 500, 0) + toy('bee', 190, 1010, 60, 12) + toy('fox', 250, 250, 360) + toy('penguin', 210, 60, 385),
        'hard': logo + board(play[1], 780, 66, 470, 5) + board(play[2], 440, 96, 440, -5) + toy('whale', 270, 60, 370) + toy('unicorn', 180, 1010, 440),
    }
    for name, scene in scenes.items():
        page = browser.new_page(viewport={'width': 1200, 'height': 630})
        page.set_content(f'{css}<div style="{sky}">{hill}{scene}</div>', wait_until='load')
        shot = Image.open(io.BytesIO(page.screenshot())).convert('RGB')
        shot.save(OUT / f'img/og-{name}.jpg', quality=86, optimize=True, progressive=True)
        page.close()


def main():
    (OUT / 'print').mkdir(exist_ok=True)
    (OUT / 'img/print').mkdir(exist_ok=True)
    with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
        browser = p.chromium.launch()
        for code in data['texts']:
            page = browser.new_page()
            page.set_content(pdf_html(code), wait_until='load')
            page.evaluate('document.fonts.ready')
            name = NAMES.get(code, 'arrow-puzzles-' + code)
            target = OUT / f'print/fletch-{name}.pdf'
            page.pdf(path=str(target), prefer_css_page_size=True, print_background=True, tagged=True, outline=False)
            page.close()
            subprocess.run(['pdftoppm', '-r', '150', '-png', str(target), f'{tmp}/{code}'], check=True)
            shots = sorted(Path(tmp).glob(f'{code}-*.png'))
            for k in range(6):
                Image.open(shots[k + 1]).convert('RGB').resize((620, 877), Image.LANCZOS).save(OUT / f'img/print/{code}-{k + 1}.webp', quality=80, method=6)
            print(code, target.name, f'{target.stat().st_size / 1000:.0f} kB', len(shots), 'pages')
        links(browser)
        browser.close()


if __name__ == '__main__':
    main()
