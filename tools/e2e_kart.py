"""5.0: « Grand Prix » (mode-kart.ts): the way from the home page into the garage and out again, cars that are bought, the page of the
circuits, a race from the start to the results, pause and the back button, a cup of four races (the app is closed in the middle), the
podium, the second cup, a race against the clock, what is left behind, and whether everything on the page has its own place on small,
usual and lying phones.
The 3D is drawn without a graphics chip here: a small window, and the clock is moved by hand (KartMode.ff).

Usage: python3 tools/e2e_kart.py [way] [cup] [sizes [320x568 …]]      (nothing: all of it)
"""
import sys
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, check, done

SLOW = 120000
K = '__g.kart'
HERE = ['fox', 'heart', 'catface', 'dogface', 'teddy', 'bee', 'whale']
SAVE = {'isle': {'told': 3, 'here': HERE}}
RACED = {**SAVE, 'kart': {'seen': ['first']}}  # who has had the first race: Grand Prix opens the garage
# who keeps an interval or a picture loop going
COUNT = """(() => {
  const C = window.__count = { raf: 0, frames: 0, iv: new Set() };
  const R = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => R((t) => { C.raf++; f(t); });
  const loop = () => { C.frames++; R(loop); }; R(loop);
  const si = window.setInterval.bind(window), ci = window.clearInterval.bind(window);
  window.setInterval = (f, ms, ...a) => { const id = si(f, ms, ...a); C.iv.add(id); return id; };
  window.clearInterval = (id) => { C.iv.delete(id); ci(id); };
})();"""
LEFT_OVER = "() => ({ canvas: document.querySelectorAll('canvas').length, iv: __count.iv.size, body: document.body.children.length, page: document.querySelectorAll('.kt-page').length })"
# parts that stick out of the page, or two that touch each other
APART = """(q) => { const W = innerWidth, H = innerHeight, bad = [], R = [];
  for (const s of q) for (const e of document.querySelectorAll('.kt-page ' + s)) {
    const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (!r.width || !r.height || c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.05) continue;
    if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) bad.push(s + ' sticks out: ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
    R.push([s, r]); }
  R.forEach(([a, x], i) => R.slice(i + 1).forEach(([b, y]) => { const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top); if (w > 2 && h > 2) bad.push(a + ' and ' + b + ' touch'); }));
  return bad; }"""
CUT = """(q) => [...document.querySelectorAll('.kt-page ' + q)].filter((e) => e.getBoundingClientRect().width && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim().slice(0, 40))"""


def race_on(p, label=None):
    """The race is there; from now on the clock is moved by hand."""
    ok = p.until(f"{K}.view === 'race' && !document.querySelector('.kt-veil.on')", label, SLOW)
    p.ev(f'() => {K}.show.stop()')
    return ok


def to_the_end(p, limit=60):
    """The player's kart drives by itself until everybody has the results."""
    for _ in range(limit):
        if p.ev(f'() => {K}.view') == 'end' and p.ev("() => !!document.querySelector('.kt-res')"):
            return True
        p.ev(f'() => {K}.ff({K}.view === "end" ? 1.2 : 8, true)')
    return False


def garage(p, label=None):
    return p.until(f"{K}.active && {K}.view === 'garage' && !!document.querySelector('.kt-dock') && !document.querySelector('.kt-veil.on')", label, SLOW)


def way(br):
    p = Phone(br, SAVE, w=340, h=640, query='?debug&ads=off&nolite', init=COUNT)
    save = lambda: p.ev('() => __g.store.data.kart')
    # (the home page as it is after any other page: its land in depth has a loop of its own)
    p.wait(900)
    p.ev('() => { __g.openStats(); }')
    p.wait(500)
    p.ev('() => { __g.showHome(); }')
    p.wait(2500)
    before = p.ev(LEFT_OVER)
    a = p.ev('[__count.raf, __count.frames]')
    p.wait(1200)
    b = p.ev('[__count.raf, __count.frames]')
    base = (b[0] - a[0]) / max(1, b[1] - a[1])
    print('the garage')
    p.tap('#a-kart')
    race_on(p, 'the very first tap on Grand Prix is a race at once')
    check(save()['speed'] == 0 and p.ev(f'() => {K}.race.o.speed') == 0, 'on the easiest step')
    p.back()
    p.tap('.kt-stop [data-do=leave]')
    garage(p, 'the garage comes after it')
    check(p.ev("() => document.querySelectorAll('.kt-dots i').length") == 10 and len(save()['cars']) == 3, 'ten cars, three of them open')
    p.tap('.kt-arrow.next'), p.tap('.kt-arrow.next')
    check(save()['car'] == 'buggy', 'the arrow shows the next car, an open one is taken')
    p.tap('.kt-arrow.next')
    check(bool(p.ev("() => document.querySelector('.kt-go .cta.off')")) and save()['car'] == 'buggy', 'a closed car says how many arrows are missing')
    p.tap('.kt-go .cta')
    check(len(save()['cars']) == 3 and save()['coins'] == 0, '... and is not sold for nothing')
    p.ev(f"() => {{ __g.store.data.kart.coins = 70; {K}.paint(); }}")
    p.tap('.kt-go .cta')
    check(save()['cars'][-1] == 'formula' and save()['coins'] == 10 and save()['car'] == 'formula', 'with enough arrows it is opened and taken')
    p.tap('.kt-toys button:nth-child(3)')
    check(save()['toy'] == p.ev("() => document.querySelector('.kt-toys .on').dataset.toy") != '', 'another toy at the wheel')
    p.tap('.kt-dock .kt-class .df-card:nth-child(2)')
    check(save()['speed'] == 1, 'the class is kept')
    p.tap('.kt-dock .kt-class .df-card:nth-child(1)')

    print('the circuits')
    p.tap('.kt-go .cta')
    p.until("!!document.querySelector('.kt-pick')", 'the page of the circuits')
    check(p.ev("() => [document.querySelectorAll('.kt-course').length, document.querySelectorAll('.kt-course[disabled]').length, document.querySelectorAll('.kt-cup.locked').length].join()") == '12,8,2', 'twelve circuits, the second and the third cup are closed')
    check(p.ev("async () => { const L = [...document.querySelectorAll('.kt-course img')]; await Promise.all(L.map((i) => i.decode().catch(() => 0))); return L.every((i) => i.naturalWidth > 100); }"), 'every circuit has its picture')
    p.back()
    garage(p, 'back: the garage')

    print('a race')
    p.tap('.kt-go .cta')
    p.tap('.kt-course[data-course=beach]')
    race_on(p, 'a touch on a circuit begins the race')
    check(p.ev(f'() => {K}.race.karts.length') == 8, 'eight karts')
    p.ev(f'() => {K}.ff(11)')
    check(p.ev(f'() => {K}.race.t') > 0.3 and not p.ev("() => document.querySelector('.kt-hud').classList.contains('off')"), 'after the flight and the lamps: go')
    p.back()
    check(p.ev(f'() => {K}.paused') and p.ev("() => !!document.querySelector('.kt-stop')"), 'back in a race: the pause')
    was = save()['auto']
    p.tap('.kt-switch[data-do=auto]')
    check(save()['auto'] != was, 'the switch for sliding is kept')
    p.tap('.kt-switch[data-do=auto]')
    p.tap('.kt-switch[data-do=left]')
    check(save()['left'] and p.ev("() => ['.kt-slide', '.kt-item'].every((q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.left < innerWidth / 2 && r.left >= 0; })"), 'the two buttons of the race go to the left')
    p.tap('.kt-switch[data-do=left]')
    check(not save()['left'] and not p.ev("() => document.querySelector('.kt-page').classList.contains('lefty')"), '... and back')
    t0 = p.ev(f'() => {K}.race.t')
    p.wait(400)
    check(p.ev(f'() => {K}.race.t') == t0, 'the race stands still')
    p.back()
    check(not p.ev(f'() => {K}.paused') and not p.ev("() => document.querySelector('.kt-stop')"), 'back again: on it goes')
    p.ev(f'() => {K}.show.stop()')
    p.ev('() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }')
    p.until(f'{K}.paused', 'the app goes to the background: pause')
    p.ev('() => { Object.defineProperty(document, "hidden", { value: false, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }')
    p.tap('.kt-stop [data-do=goon]')
    p.ev(f'() => {K}.show.stop()')
    check(to_the_end(p), 'the race comes to its end')
    s = save()
    check(s['races'] == 1 and 1 <= s['place'].get('beach.0', 0) <= 8 and s['coins'] > 10 and s['lap'].get('beach.0', 0) > 10000, f"it counts: place {s['place']}, {s['coins']} arrows, best lap {s['lap']}")
    check(p.ev("() => document.querySelectorAll('.kt-rows li').length") == 8 and p.ev("() => document.querySelectorAll('.kt-rows li.me').length") == 1, 'eight places in the list, one is mine')
    p.tap('.kt-go [data-do=garage]')
    garage(p, 'and back to the garage')

    print('against the clock')
    p.tap('.kt-go [data-do=trial]')
    p.tap('.kt-course[data-course=beach]')
    race_on(p, 'a race alone')
    check(p.ev(f'() => {K}.race.karts.length') == 1 and not p.ev("() => document.querySelector('.kt-item')"), 'nobody else, no surprises')
    p.ev(f'() => {K}.ff(11)')
    check(to_the_end(p), 'it comes to its end')
    check(save()['best'].get('beach.0', 0) > 30000 and p.ev("() => document.querySelectorAll('.kt-laps li').length") == 3, f"the time is kept ({save()['best']}), three laps")

    print('leaving in the middle')
    p.tap('.kt-go [data-do=again]')
    race_on(p, 'once more')
    p.ev(f'() => {K}.ff(12)')
    p.back()
    p.tap('.kt-stop [data-do=restart]')
    race_on(p, 'again from the pause')
    p.ev(f'() => {K}.race.o.speed = 3')  # the fourth class once lost the player's kart on « go on »
    p.ev(f'() => {K}.ff(8)')
    p.back()
    p.tap('.kt-stop [data-do=goon]')
    p.ev(f'() => {K}.show.stop()')
    p.ev(f'() => {K}.ff(3, true)')
    check(p.ev(f'() => {{ const k = {K}.race.karts.find((k) => !k.mind); return [k.u, k.s, k.v, k.psi, {K}.race.o.help].every(Number.isFinite); }}'), 'pause, go on in the fourth class: the kart is still on the road')
    p.back()
    p.tap('.kt-stop [data-do=leave]')
    garage(p, 'the pause leads back to the garage')
    p.back()
    p.until("!document.querySelector('.kt-page') && __g.ui.current === 'home'", 'and the garage to the home page')
    p.wait(2500)
    after = p.ev(LEFT_OVER)
    check(after['page'] == 0 and after['iv'] <= before['iv'] + 1 and after['body'] <= before['body'] and after['canvas'] <= before['canvas'] + 1, f'nothing is left behind but the clock of the music ({before} → {after})')
    a = p.ev('[__count.raf, __count.frames]')
    p.wait(1200)
    b = p.ev('[__count.raf, __count.frames]')
    more = (b[0] - a[0]) / max(1, b[1] - a[1])
    check(more < base + 0.4, f'no picture loop of the races runs on ({base:.1f} → {more:.1f})')
    # quickly in and out again: the page must not come back by itself
    p.ev("__g.openScreen('kart')")
    p.wait(60)
    p.ev(f'() => {{ {K}.close(); __g.showHome(); }}')
    p.wait(2500)
    check(not p.ev("() => document.querySelector('.kt-page')"), 'closed while it was opening: it stays closed')
    p.close()


def cup(br):
    p = Phone(br, RACED, w=300, h=560, query='?debug&ads=off&nolite')
    save = lambda: p.ev('() => __g.store.data.kart')
    p.ev("__g.openScreen('kart')")
    garage(p)
    print('a cup of four races')
    p.tap('.kt-go .cta')
    p.tap('.kt-cup:first-of-type [data-do=cup]')
    for n in range(4):
        race_on(p, f'race {n + 1} begins')
        check(p.ev(f'() => {K}.plan.course') == ['beach', 'mill', 'snow', 'city'][n], 'the right circuit')
        p.ev(f'() => {K}.ff(11)')
        check(to_the_end(p), 'it comes to its end')
        T = save()['tour']
        check((T is None) if n == 3 else (T['at'] == n + 1 and sum(T['points'].values()) == 58 * (n + 1)), 'the points are kept' if n < 3 else 'the cup is over')
        p.tap('.kt-go .cta')
        p.until("!!document.querySelector('.kt-table')", 'the table of the cup')
        if n == 1:
            print('  the app is closed in the middle')
            p.ev('() => __g.store.save()')
            p.reload()
            p.ev("__g.openScreen('kart')")
            garage(p)
            p.tap('.kt-arrow.next')  # another car for the next race
            p.tap('.kt-go .cta')
            check('3' in p.ev("() => document.querySelector('.kt-cup:first-of-type .cta').textContent"), 'the button says that the third race comes now')
            p.tap('.kt-cup:first-of-type [data-do=cup]')
            p.until(f'{K}.view === "race"', None, SLOW)
            check(p.ev(f'() => {K}.race.karts.find((k) => !k.mind).car') == save()['car'], 'with the car that was chosen in between')
        elif n < 3:
            p.tap('.kt-go [data-do=round]')
    s = save()
    check(1 <= s['cups'].get('sun.0', 0) <= 8, f"the place in the cup counts before the podium: {s['cups']}")
    p.tap('.kt-go [data-do=round]')
    p.until("!!document.querySelector('.kt-final') && !document.querySelector('.kt-veil.on')", 'the podium', SLOW)
    check(bool(p.ev("() => document.querySelector('.kt-opened')")), 'it says that a new cup is open')
    p.tap('.kt-go [data-do=garage]')
    garage(p, 'back to the garage')
    p.tap('.kt-go .cta')
    check(p.ev("() => document.querySelectorAll('.kt-course[disabled]').length") == 4, 'the second cup is open, the third one still closed')
    p.tap('.kt-course[data-course=space]')
    race_on(p, 'the loop of stars begins')
    p.ev(f'() => {K}.ff(11)')
    check(to_the_end(p), 'and comes to its end')
    p.close()


def sizes(br):
    print('everything has its place')
    ONLY = [a for a in sys.argv[1:] if 'x' in a and a[0].isdigit()]
    for w, h, lang in ((320, 568, 'de'), (360, 640, 'fr'), (412, 915, 'ru'), (360, 740, 'ar'), (844, 390, 'fr'), (640, 312, 'de'), (820, 1180, 'en')):
        if ONLY and f'{w}x{h}' not in ONLY:
            continue
        p = Phone(br, {**SAVE, 'kart': {'coins': 1250, 'seen': ['cups', 'first']}, 'settings': {'style': 'family', 'view': '2d', 'lang': lang}}, w=w, h=h, query='?debug&ads=off&nolite')
        name = f'{w}x{h} {lang}'
        p.ev("__g.openScreen('kart')")
        garage(p)
        p.wait(500)
        check(not (b := p.ev(APART, ['.kt-head .kt-round', '.kt-purse', '.kt-logo', '.kt-arrow', '.kt-dock'])), f'{name}: garage {b or ""}')
        check(not (b := p.ev(APART, ['.kt-name', '.kt-stats', '.kt-toys', '.kt-dock .kt-class', '.kt-go'])), f'{name}: the sheet of the garage {b or ""}')
        check(not (b := p.ev(CUT, ':is(.kt-name b, .kt-class .df-card b, .kt-go b, .kt-stats span)')), f'{name}: no word is cut {b or ""}')
        p.tap('.kt-go .cta')
        p.wait(400)
        check(not (b := p.ev(CUT, ':is(.kt-course b, .kt-cup h3 b, .kt-cup .cta b)')), f'{name}: circuits {b or ""}')
        p.ev(f"() => {{ void {K}.begin({{ course: 'space', trial: false }}); }}")
        race_on(p)
        p.ev(f"() => {{ {K}.ff(11); {K}.race.karts.find((k) => !k.mind).item = 'arrow3'; {K}.race.karts.find((k) => !k.mind).uses = 3; {K}.ff(0.1); }}")
        p.wait(450)
        check(not (b := p.ev(APART, ['.kt-pause', '.kt-top', '.kt-map', '.kt-place', '.kt-order', '.kt-item', '.kt-slide'])), f'{name}: race {b or ""}')
        p.back()
        check(not (b := p.ev(APART, ['.kt-sheet > *'])) and not (b := p.ev(CUT, ':is(.kt-switch span, .kt-sheet b, .kt-pair span)')), f'{name}: pause {b or ""}')
        p.back()
        p.ev(f'() => {K}.show.stop()')
        to_the_end(p)
        p.wait(900)
        p.ev("async () => { await Promise.all(document.getAnimations().filter((a) => a.effect.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => 0))); }")  # (a slow machine is still sliding the sheet in)
        check(not (b := p.ev(APART, ['.kt-res h2', '.kt-rows', '.kt-won', '.kt-res .kt-go'])), f'{name}: results {b or ""}')
        p.close()


def main():
    want = [a for a in sys.argv[1:] if a in ('way', 'cup', 'sizes')] or ['way', 'cup', 'sizes']
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
        for part in want:
            {'way': way, 'cup': cup, 'sizes': sizes}[part](br)
        br.close()
    done()


if __name__ == '__main__':
    main()
