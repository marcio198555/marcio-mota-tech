"""3.0: site/static/fonts/h-<language>.woff2: the font of the headings, cut down to the letters of the page in that language
(5 to 25 kB each). Run again when a heading changes: python3 tools/site_fonts.py FOLDER_WITH_THE_FONTS
Needs fonttools and brotli. All fonts are under the SIL Open Font License 1.1."""
import html, json, subprocess, sys, tempfile
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
ROOT = Path(__file__).resolve().parent.parent; SITE = ROOT / 'site'; SRC = Path(sys.argv[1]); CJK = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
FONT = {'ru': ('Nunito.ttf', 900), 'uk': ('Nunito.ttf', 900), 'ar': ('BalooBhaijaan2.ttf', 800), 'th': ('Mitr-SemiBold.ttf', 0), 'ko': ('Jua-Regular.ttf', 0), 'ja': ('MPLUSRounded1c-Black.ttf', 0), 'zh-cn': (CJK, 2), 'zh-tw': (CJK, 3)}
KEYS = ('play', 'why_title', 'why1_title', 'why2_title', 'why3_title', 'why4_title', 'video_title', 'faq_title', 'q1', 'q2', 'q3', 'q4', 'end_title', 'lost_title')
texts = json.loads((SITE / 'texts.json').read_text(encoding='utf-8')); words = json.loads((SITE / 'words30.json').read_text(encoding='utf-8')); out = SITE / 'static/fonts'; made = {}
guide = json.loads((SITE / 'guide.json').read_text(encoding='utf-8'))['texts']
puzzle = json.loads((SITE / 'puzzle-texts.json').read_text(encoding='utf-8'))['texts']
cards = [json.loads((SITE / f'{f}-texts.json').read_text(encoding='utf-8')) for f in ('maker', 'birthday')]
def words_of(x): return x if isinstance(x, str) else ''.join(words_of(y) for y in (x.values() if isinstance(x, dict) else x))
def more(code):  # 4.0: the headings of the guide and of the pages with boards (all their letters, dates too)
    g = guide.get(code); made = ''.join(words_of(c[code]) for c in cards if code in c)  # the card pages: all their letters too
    return made if not g else made + (words_of(puzzle[code]) + '0123456789.,·+' if code in puzzle else '') + ''.join([g['h1'], g['again'], g['end'], g['real'][0], '?', *(x[0] for k in ('steps', 'special', 'faq') for x in g[k])])
def letters(code):
    t, w = texts[code], words[code]
    return ''.join(sorted(set(''.join([more(code)] + [t[k] for k in KEYS] + [w['h1'], w['make'], *w['names'], *(w[k][0] for k in ('egg', 'pure', 'hard', 'music', 'toys', 'worlds', 'card')), *w['hard'][1]]).replace('\n', ' ').replace('|', '').replace('~', ' ') + ' 0123456789')))
with tempfile.TemporaryDirectory() as tmp:
    for code in texts:
        name, how = FONT.get(code, ('Baloo2.ttf', 800)); extra = []
        if name == CJK: source, extra = CJK, [f'--font-number={how}']
        else:
            source = f'{tmp}/{name}-{how}.ttf'
            if source not in made:
                f = TTFont(SRC / name)
                if how: f = instancer.instantiateVariableFont(f, {'wght': how})
                f.save(source); made[source] = 1
        have = TTFont(source, fontNumber=how if name == CJK else -1).getBestCmap(); text = letters(code); lost = [c for c in text if ord(c) not in have and c not in '\u200b\u00a0\u202f\u2019']
        target = out / f'h-{code}.woff2'
        subprocess.run(['pyftsubset', source, *extra, f'--text={text}', f'--output-file={target}', '--flavor=woff2', '--layout-features=*', '--no-hinting', '--desubroutinize', '--name-IDs=1,2', '--drop-tables+=DSIG'], check=True)
        print(f'{code:6} {Path(name).name:26} {len(text):4} letters {target.stat().st_size / 1000:5.1f} kB', ('NOT IN THE FONT: ' + ''.join(lost)) if lost else '')
