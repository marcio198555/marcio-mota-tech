"""4.0: adds the two new places of the home page (the egg you turn, the stone ball) to site/words30.json, in 20 languages: headings from
the store pictures (tools/film/words40.json), texts from the store listing of 4.0. python3 tools/site_words40.py FOLDER_WITH_THE_LISTINGS"""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent; F = ROOT / 'site/words30.json'
STORE = {'en': 'en-US', 'fr': 'fr-FR', 'pt': 'pt-PT', 'es': 'es-ES', 'de': 'de-DE', 'it': 'it-IT', 'ja': 'ja-JP', 'ko': 'ko-KR', 'zh-cn': 'zh-CN', 'zh-tw': 'zh-TW', 'ru': 'ru-RU', 'tr': 'tr-TR', 'pl': 'pl-PL', 'nl': 'nl-NL', 'hi': 'hi-IN'}
words = json.loads(F.read_text(encoding='utf-8')); cap = json.loads((ROOT / 'tools/film/words40.json').read_text(encoding='utf-8'))
for code, w in words.items():
    lines = [l.strip() for l in (Path(sys.argv[1]) / f'{STORE.get(code, code)}.txt').read_text(encoding='utf-8').split('\n')]
    at = next(i for i, l in enumerate(lines) if '4.0' in l); new = [l.lstrip('•・ ').strip() for l in lines[at + 1:] if l and l[0] in '•・'][:5]
    w['egg'] = ['\n'.join(cap[code]['egg']), new[0]]; w['pure'] = ['\n'.join(cap[code]['ball']), new[1]]; w['hard'] = ['\n'.join(cap[code]['hard']), cap[code]['pills']]; w['gems'] = new[3]
    print(code, '|', w['egg'][1], '|', w['pure'][1], '|', w['gems'], '|', ' '.join(w['hard'][1]))
F.write_text(json.dumps(words, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
