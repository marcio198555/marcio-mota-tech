"""Grand Prix, what came after e2e_kart.py: the photo finish, the race of the day, the short cuts.
Usage: python3 tools/e2e_kart2.py [photo] [day] [cuts]      (nothing: all of it); pictures go to $KART_PICS if it is set"""
import os, sys
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, check, done
from e2e_kart import APART, K, SAVE, RACED, SLOW, race_on, to_the_end, garage

PICS = os.environ.get('KART_PICS')
ME = f"{K}.race.karts.find((k) => !k.mind)"


def shot(p, name):
    if PICS:
        p.page.screenshot(path=f'{PICS}/{name}.png', timeout=120000)


def near_the_line(p, behind, rival=1.0):
    """The player and one other a few metres before the last line, `behind` metres apart."""
    p.ev(f"""([behind]) => {{ const r = {K}.race, me = {ME}, o = r.karts.find((k) => k.mind), all = r.o.laps * r.road.L, line = {K}.land.info.start;
      [[me, 10, -1.6], [o, 10 + behind, 1.4]].forEach(([k, back, u]) => {{ Object.assign(k, {{ way: all - back, s: r.road.wrap(line - back), lap: r.o.laps, u, psi: 0, v: 14, spin: 0, laps: [20, 20, 20].slice(0, r.o.laps - 1) }}); }});
      for (const k of r.karts) if (k !== me && k !== o) Object.assign(k, {{ way: 5, s: r.road.wrap(line + 5), lap: 1 }}); }}""", [behind])


def photo(br):
    print('photo finish')
    p = Phone(br, RACED)
    p.ev("__g.openScreen('kart')")
    garage(p)
    p.ev(f"() => {{ void {K}.begin({{ course: 'beach', trial: false }}); }}")
    race_on(p, 'a race')
    p.ev(f"() => {{ window.__shared = []; {K}.d.native.shareImage = (u, text) => __shared.push([u.slice(0, 22), u.length, text]); }}")
    p.ev(f'() => {K}.ff(14, true)')
    near_the_line(p, 0.9)
    for _ in range(30):
        if p.ev("() => !!document.querySelector('.kt-photo')"):
            break
        p.ev(f'() => {K}.ff(0.1, true)')
    check(p.ev("() => !!document.querySelector('.kt-photo')"), 'two within a fifth of a second: a photo')
    p.until("() => !!document.querySelector('.kt-photo img')", 'the picture with the times', SLOW)
    shot(p, 'photo')
    check(p.ev(f'() => {K}.race.karts.every((k) => [k.s, k.u, k.v, k.h].every(Number.isFinite))'), 'the karts are as they were')
    to_the_end(p)
    p.until("() => !!document.querySelector('.kt-keep img')", 'the picture stays with the results', SLOW)
    shot(p, 'photo-results')
    p.tap('[data-do=photo]')
    check(p.ev("() => __shared.length === 1 && __shared[0][0] === 'data:image/png;base64,' && __shared[0][1] > 20000"), '« Partager » hands over a picture')
    p.tap('[data-do=again]')
    race_on(p, 'again')
    p.ev(f'() => {K}.ff(14, true)')
    near_the_line(p, 9)
    p.ev(f'() => {K}.ff(1.6, true)')
    check(p.ev(f"() => !document.querySelector('.kt-photo') && {ME}.done !== null"), 'far apart: no photo')


def day(br):
    print('the race of the day')
    p = Phone(br, {**RACED, 'kart': {'seen': ['first'], 'races': 3}})
    p.ev("__g.openScreen('kart')")
    garage(p)
    check(p.ev("() => !!document.querySelector('.kt-day img')"), 'a tile in the garage')
    p.wait(1500)
    shot(p, 'day-garage')
    p.tap('.kt-day')
    race_on(p, 'it starts')
    check(p.ev(f'() => {K}.race.karts.length') == 1 and p.ev(f'() => {K}.race.o.speed') == 1, 'alone, the same class for everybody')
    n = p.ev(f'() => {K}.plan.day')
    to_the_end(p)
    d = p.ev('() => __g.store.data.kart.day')
    check(d and d['n'] == n and d['best'] > 0, 'the time of the day is kept')
    check(p.ev("() => !!localStorage.getItem('fletch.ghost.day')"), 'with its ghost')
    p.tap('[data-do=again]')
    race_on(p, 'again')
    check(p.ev(f'() => !!{K}.rival && {K}.wants === 0'), 'the own drive goes along')
    # midnight passes during the race: the result stays with the day it was started on
    p.ev(f'() => {{ const t = {K}.d.today(); {K}.d.today = () => t + 1; }}')
    to_the_end(p)
    check(p.ev('() => __g.store.data.kart.day.n') == n, 'midnight in the race: counted for its own day')
    p.tap('[data-do=again]')
    race_on(p, 'again after midnight')
    check(p.ev(f'() => {K}.plan.day') == n + 1 and p.ev(f'() => {K}.rival === null || {K}.wants > 0'), '« again » takes the new day')


def small(br):
    print('the tile on small screens')
    for w, h, lang in ((320, 568, 'de-DE'), (412, 860, 'fr-CH'), (640, 312, 'de-DE'), (844, 390, 'ar')):
        p = Phone(br, {**RACED, 'kart': {'seen': ['first'], 'races': 3}}, w=w, h=h, lang=lang, query='?debug&ads=off&nolite')
        p.ev("__g.openScreen('kart')")
        garage(p)
        p.wait(600)
        bad = p.ev(APART, ['.kt-day', '.kt-head .kt-round', '.kt-purse', '.kt-arrow', '.kt-dock'])
        check(not bad, f'{w}x{h} {lang}: the tile stands free ' + '; '.join(bad[:4]))
        p.ctx.close()


def main():
    parts = {'photo': photo, 'day': day, 'small': small}
    want = [a for a in sys.argv[1:] if a in parts] or list(parts)
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
        for part in want:
            parts[part](br)
        br.close()
    done()


if __name__ == '__main__':
    main()
