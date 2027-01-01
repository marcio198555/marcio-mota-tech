"""Layout check of the pages of 5.0 that qa.py does not open: collections, the fan modes with the four steps of difficulty.
Usage: python3 tools/qa_new.py de pl ar ja   (pictures go to $OUT when it is set)"""
import json, os, sys

LANGS = sys.argv[1:] or ['de', 'pl', 'ar', 'ja']
sys.argv = sys.argv[:1]
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, check, done
from qa import OVERFLOW

OUT = os.environ.get('OUT', '')


def look(p, name):
    p.wait(700)
    bad = p.ev(OVERFLOW)
    check(not bad, f'{name}: nothing cut' + ('' if not bad else ' ' + json.dumps(sorted(set(bad))[:8], ensure_ascii=False)))
    if OUT:
        p.page.screenshot(path=f'{OUT}/{name.replace(" ", "-")}.png')


with sync_playwright() as pw:
    br = pw.chromium.launch()
    for lang in LANGS:
        for w, h in ((320, 568), (412, 915)):
            for style in ('family', 'pure'):
                p = Phone(br, {'settings': {'style': style, 'view': '2d', 'lang': lang}, 'fan': {'tower': {'floor': 0, 'best': 0, 'hearts': 3, 'turn': 0, 'saved': False}}}, w=w, h=h, lang=lang)
                tag = f'{lang} {w} {style}'
                for page in ('fans', 'sets', 'free', 'gold', 'clean', 'tower', 'wind', 'thread', 'shop', 'daily'):
                    p.ev(f"() => __g.openScreen('{page}')")
                    look(p, f'{tag} {page}')
                p.ev("() => { const b = document.querySelector('#scr-fans [data-do=play]'); b && b.click(); }")
                p.wait(500)
                look(p, f'{tag} tower-play')
                p.ev("() => __g.openScreen('home')")
                p.wait(300)
                p.ev("() => __g.openScreen('sets')")
                p.wait(900)
                p.ev("() => { const c = document.querySelectorAll('#scr-fans [data-set]')[2]; c && c.click(); }")
                look(p, f'{tag} set-shown')
                p.close()
    br.close()
done()
