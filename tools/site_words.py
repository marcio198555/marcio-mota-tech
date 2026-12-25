"""3.0: site/words30.json: headings and texts of the home page, taken from the words the store and the game already have in
20 languages (captions of the store pictures, store listing, names of the worlds). Run again when one of them changes:
    python3 tools/site_words.py CAPTIONS.py LISTING.json"""
import importlib.util, json, re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('captions', sys.argv[1]); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod); CAP = mod.CAP
STORE = {'en': 'en-US', 'fr': 'fr-FR', 'pt': 'pt-PT', 'es': 'es-ES', 'de': 'de-DE', 'it': 'it-IT', 'ja': 'ja-JP', 'ko': 'ko-KR', 'zh-cn': 'zh-CN', 'zh-tw': 'zh-TW', 'ru': 'ru-RU', 'tr': 'tr-TR', 'pl': 'pl-PL', 'nl': 'nl-NL', 'hi': 'hi-IN'}
LIST = json.loads(Path(sys.argv[2]).read_text(encoding='utf-8')); CODES = list(json.loads((ROOT / 'site/config.json').read_text(encoding='utf-8'))['languages'])
js = "import {setLanguage,t} from './src/i18n'; import './src/locales'; import {themeOf} from './src/worlds'; const o={}; for (const c of %s){setLanguage(c); o[c]={names:Array.from({length:20},(_,i)=>t('journey.world.'+themeOf(i+1).id)),make:t('card.make')}} console.log(JSON.stringify(o))" % json.dumps(CODES)
GAME = json.loads(subprocess.run([str(ROOT / 'game/node_modules/.bin/tsx'), '-e', js], cwd=ROOT / 'game', capture_output=True, text=True, check=True).stdout)
END = re.compile(r'^(.{4,90}?[.!?。！？।؟])\s*(?=\S)')
def rest(bullet, code):
    """The bullet without its first sentence: the heading above says that already."""
    b = bullet.lstrip('•・ ').strip()
    if code == 'th':  # no signs between sentences: a space after one of these ends the first one
        for mark in ('60 ตัว ', '3D จริง ', 'เล่นดนตรี ', 'การ์ดดนตรี '):
            if mark in b[:60]: return b.split(mark, 1)[1]
        return b.split(' ', 1)[1]
    m = END.match(b)
    return b[m.end():] if m else b
out = {}
for c in CODES:
    full = LIST[STORE.get(c, c)]['full']; lines = [l for l in full.split('\n') if l.strip()]; new = [l for l in lines if l[0] in '•・'][:4]
    out[c] = {'h1': CAP[c][0], 'lead': lines[0], 'short': LIST[STORE.get(c, c)]['short'], 'make': GAME[c]['make'], 'names': GAME[c]['names'],
              **{k: [CAP[c][i], rest(b, c)] for k, i, b in zip(('music', 'toys', 'worlds', 'card'), (1, 2, 3, 4), new)}}
(ROOT / 'site/words30.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
for c in CODES: print(c, '|', out[c]['make'], '|', out[c]['music'][1][:70], '|', out[c]['toys'][1][:60], '|', out[c]['worlds'][1][:60], '|', out[c]['card'][1][:60], '|', out[c]['names'][13])
