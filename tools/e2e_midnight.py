"""Midnight passes while the game is open: New Year's Eve, the change of the week, the end of the winter event; and what
the board of the day looks and sounds like at Christmas, at New Year and on an ordinary day.

Usage: python3 tools/fake.py tools/e2e_midnight.py
"""
import json
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright, Browser
from e2e_lib import Phone, check, done, errors

TZ = ZoneInfo('Europe/Zurich')
_new = Browser.new_context
Browser.new_context = lambda self, *a, **k: _new(self, *a, timezone_id='Europe/Zurich', **k)
SHIFT = """(() => { const R = Date;
const skew = () => Number(sessionStorage.getItem('skew') ?? %d - R.now());
if (sessionStorage.getItem('skew') === null) sessionStorage.setItem('skew', String(%d - R.now()));
window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + skew()); } static now() { return R.now() + skew(); } }; })();
window.__hidden = false; Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hidden });
window.__away = (on) => { window.__hidden = on; document.dispatchEvent(new Event('visibilitychange')); };"""
DAY0 = datetime(2026, 1, 1).date()


def idx(y, m, d):
    return (datetime(y, m, d).date() - DAY0).days


def at(br, when, save):
    ms = int(when.replace(tzinfo=TZ).timestamp() * 1000)
    base = {'level': 130, 'wins': 129, 'settings': {'style': 'family', 'view': '2d'}, 'age': {'g': 3, 'at': 4e12}}
    base.update(save)
    return Phone(br, base, init=SHIFT % (ms, ms))


def to(p, when):
    """Sets the clock (a few seconds before midnight, once the board or page is there)."""
    ms = int(when.replace(tzinfo=TZ).timestamp() * 1000)
    p.ev('(ms) => { const d = performance.timeOrigin + performance.now(); sessionStorage.setItem("skew", String(ms - d)); }', ms)


def midnight(p):
    d = p.ev('() => new Date().getDate()')
    p.until(f'new Date().getDate() !== {d}', 'midnight has passed', 60000)
    p.wait(1500)


def solve(p):
    for _ in range(600):
        if p.ev('() => !__g.play || __g.play.done || __g.play.over'):
            break
        p.ev('() => { const id = __g.play.board.bestHint(); if (id >= 0) __g.tap(id); }')
        p.wait(60)
    p.wait(3500)
    return check(p.ev('() => __g.play.done'), 'the board is solved')


def daily_of(p):
    return p.ev('() => ({ done: Object.keys(__g.store.data.daily.done).map(Number).sort((a, b) => a - b), streak: __g.store.data.daily.streak, last: __g.store.data.daily.last })')


def dressed(p):
    """The land, the outline and the tune of the board of the day that is open."""
    return p.ev('() => [__g.pieceOf(), __g.play.level.shape, __g.play.tune ? __g.play.tune.tune.id : ""]')


CAROLS = ('tannenbaum', 'bells', 'halls')


def home(p):
    p.ev('() => { __g.ui.closeModal(false); __g.openScreen("home"); }')
    p.wait(700)


def play_daily(p):
    p.tap('#a-daily')
    p.tap('#d-play')
    p.until("!!__g.play && __g.play.kind === 'daily' && !__g.play.done", 'the daily board opens', 30000)
    p.wait(1200)
    return p.ev('() => __g.play.day')


with sync_playwright() as pw:
    br = pw.chromium.launch()
    eve, ny = idx(2026, 12, 31), idx(2027, 1, 1)
    streak5 = {'daily': {'done': {str(eve - 1): 3}, 'streak': 5, 'best': 5, 'last': eve - 1}}

    print('a daily board begun on 31 December, finished after midnight')
    p = at(br, datetime(2026, 12, 31, 23, 50), streak5)
    check(play_daily(p) == eve, 'the board of 31 December')
    to(p, datetime(2026, 12, 31, 23, 59, 52))
    p.ev('() => __g.tap(__g.play.board.bestHint())')
    midnight(p)
    solve(p)
    d = daily_of(p)
    check(eve in d['done'] and d['streak'] == 6 and d['last'] == eve, f'it counts for 31 December, the streak goes on {d}')
    home(p)
    check(play_daily(p) == ny, "then the board of 1 January is there")
    look = dressed(p)
    check(look == ['newyear', 'snowflake', 'auld'], f'New Year night: the village, a snowflake, Auld Lang Syne {look}')
    solve(p)
    d = daily_of(p)
    check(ny in d['done'] and d['streak'] == 7 and d['last'] == ny, f'and counts too {d}')
    p.close()

    print('midnight on the home page')
    p = at(br, datetime(2026, 12, 31, 23, 59, 50), streak5)
    midnight(p)
    check(play_daily(p) == ny, "a tap on the daily challenge brings the new day's board")
    check(daily_of(p)['streak'] == 5, 'nothing is lost by waiting')
    solve(p)
    d = daily_of(p)
    check(d['streak'] >= 1 and ny in d['done'], f'won: {d} (31 December was not played)')
    p.close()

    print('midnight with the calendar open')
    p = at(br, datetime(2026, 12, 31, 23, 59, 45), streak5)
    p.tap('#a-daily')
    midnight(p)
    p.tap('#d-play')
    p.until("!!__g.play && __g.play.kind === 'daily'", 'play from the calendar', 30000)
    check(p.ev('() => __g.play.day') in (eve, ny), f"it opens a real day {p.ev('() => __g.play.day')}")
    home(p)
    p.ev('() => __away(true)')
    p.ev('() => __away(false)')
    p.tap('#a-daily')
    p.wait(700)
    check(p.page.locator('#d-cal').inner_text().strip().startswith('1') or p.ev("() => !!document.querySelector('#d-cal')"), 'the calendar stands')
    p.close()

    for label, day, month, year in (('New Year', 31, 12, 2026), ('the change of the week', 3, 1, 2027)):
        print(f'a week board across midnight: {label}')
        p = at(br, datetime(year, month, day, 23, 50), {})
        p.ev("() => __g.long.open('week')")
        p.wait(1000)
        p.tap('[data-go=seven][data-n="0"]')
        p.until("!!__g.play && !!__g.play.long && !__g.play.done", 'the first board of the week', 30000)
        to(p, datetime(year, month, day, 23, 59, 52))
        p.ev('() => __g.tap(__g.play.board.bestHint())')
        midnight(p)
        solve(p)
        w = p.ev('() => __g.store.data.long.week')
        check(list(w) and all(k.startswith('0.') for k in w), f'it is kept in the week it was begun in {w}')
        home(p)
        p.ev("() => __g.long.open('week')")
        p.wait(1000)
        won = p.page.locator('.tile.won').count()
        check(won == (1 if label == 'New Year' else 0), f'the page of the week shows {"it" if label == "New Year" else "the new week, empty"} ({won})')
        p.close()

    print('the end of the winter event')
    p = at(br, datetime(2027, 1, 1, 23, 59, 45), {})
    badge = lambda: p.page.locator('.h5-event').count()
    check(badge() == 1 and '1' in p.page.locator('.h5-event').inner_text() and '6' not in p.page.locator('.h5-event').inner_text(), 'on 1 January the badge of the event says until when')
    midnight(p)
    p.ev('() => __away(true)')
    p.ev('() => __away(false)')
    home(p)
    check(badge() == 0, 'on 2 January the badge is gone')
    check(play_daily(p) == idx(2027, 1, 2), 'the board of 2 January')
    look = dressed(p)
    check(look[0] == 'daily' and look[1] not in ('tree', 'snowflake', 'gift') and look[2] not in CAROLS + ('auld',), f'an ordinary board {look}')
    solve(p)
    p.close()

    for when, lands, shapes, carol, event in (
        (datetime(2026, 12, 20, 12), 'winter', ('tree', 'snowflake', 'gift'), True, 1),
        (datetime(2026, 12, 28, 12), 'newyear', ('snowflake',), False, 1),
        (datetime(2027, 7, 15, 12), 'daily', None, False, 0),
    ):
        print(f'the board of the day on {when:%d %B}')
        p = at(br, when, {})
        check(p.page.locator('.h5-event').count() == event, 'the badge of the winter event' if event else 'no badge')
        play_daily(p)
        look = dressed(p)
        check(look[0] == lands and (look[1] in shapes if shapes else look[1] not in ('tree', 'snowflake', 'gift')) and (look[2] in CAROLS) == carol, f'{look}')
        p.close()
    check(not errors, f'no error {errors[:3]}')
    br.close()
done()
