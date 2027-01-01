"""5.0: the wind and the thread (mode-fans.ts, rules: modes.ts), played with real touches: their page standing and lying, in both
styles; a riddle to its end; what is kept when the game is closed and opened again (the stars, the riddle that comes next, a
riddle left halfway with its price); out of breath on « expert ».

Usage: python3 tools/e2e_ways.py
"""
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, check, done

# the head of an arrow on the screen, or null when something else lies above it there
XY = """(id) => { const p = __g.play; const a = p.board.get(id); const w = p.level.w; const c = a.cells[a.cells.length - 1];
  const r = document.getElementById('board').getBoundingClientRect();
  const x = r.left + __g.view.sx((c % w) + 0.5), y = r.top + __g.view.sy(Math.floor(c / w) + 0.5);
  const top = document.elementFromPoint(x, y); return top && top.tagName === 'CANVAS' ? [x, y] : null; }"""
# where a board of a way stands
AT = """() => { const p = __g.play; const f = p && p.fan; const w = f && f.way; if (!w) return null;
  const free = p.board.freeArrows();
  const fit = free.filter((i) => (f.kind === 'wind' ? w.web.dir[i] === w.at.wind : w.at.last < 0 || w.web.near[w.at.last].has(i)));
  return { kind: f.kind, key: p.key, n: f.n, par: f.par, price: w.price, budget: w.budget > 1e8 ? -1 : w.budget, wind: w.at.wind, last: w.at.last, gone: [...p.gone],
    left: p.board.remaining, total: p.total, free, fit, done: p.done, over: p.over, tag: document.querySelector('#hud-top').innerText.replace(/\\s+/g, ' ') }; }"""
# the page in front of a way: what is to be seen and where
PAGE = """() => { const s = document.querySelector('#scr-fans'); const r = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); };
  const b = s.querySelector('[data-play]'), c = s.querySelector('.fan-mini'), look = s.querySelector('.fan-look');
  const ink = (() => { try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 40) n++; return n; } catch (e) { return -1; } })();
  const cs = getComputedStyle(b);
  return { page: s.dataset.page, play: r(b), pic: r(c), look: r(look), vw: innerWidth, vh: innerHeight, wide: document.documentElement.scrollWidth, ink, cta: b.classList.contains('cta'),
    paint: cs.backgroundImage !== 'none', high: Math.round(b.getBoundingClientRect().height), count: s.querySelector('.fan-count').innerText.replace(/\\s+/g, ' '),
    stars: (s.querySelector('.fan-stars') || { innerText: '' }).innerText.trim(), steps: s.querySelectorAll('.df-card').length, on: [...s.querySelectorAll('.df-card')].findIndex((e) => e.classList.contains('on')),
    top: (() => { const q = b.getBoundingClientRect(); const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!e && (e === b || b.contains(e)); })() }; }"""
WAYS = ('wind', 'thread')


def main():
    with sync_playwright() as pw:
        br = pw.chromium.launch()

        def at(p):
            return p.ev(AT)

        def touch(p, aid):
            xy = p.ev(XY, aid)
            if not xy:
                return False
            p.page.touchscreen.tap(*xy)
            return True

        def settle(p, was, ms=6000):
            """Waits until the board has moved on from `was` (an arrow gone, a breath paid, the end)."""
            p.until(f"!__g.play || !__g.play.fan || !__g.play.fan.way || __g.play.done || __g.play.over || __g.play.board.remaining !== {was['left']} || __g.play.fan.way.price !== {was['price']}", None, ms)
            p.wait(120)

        def move(p):
            """One move of a player who keeps to the rule where he can: an arrow that fits; else a breath (the wind) or a cut (the thread)."""
            s = at(p)
            if not s or s['done'] or s['over'] or not s['left']:
                return None
            if s['fit']:
                if not any(touch(p, i) for i in s['fit']):
                    return None
            elif s['kind'] == 'wind':
                p.tap('#b-undo')
            else:
                aid = next((i for i in s['free'] if p.ev(XY, i)), None)
                if aid is None:
                    return None
                touch(p, aid)  # the first touch asks …
                p.wait(350)
                touch(p, aid)  # … the second one cuts
            settle(p, s)
            return s

        def play_out(p, most=400):
            n = 0
            while n < most and move(p):
                n += 1
            return n

        def open_way(p, way):
            p.ev(f"() => __g.openScreen('{way}')")
            ok = p.until(f"__g.ui.current === 'fans' && document.querySelector('#scr-fans').dataset.page === '{way}' && !!document.querySelector('#scr-fans [data-play]')", None, 15000)
            p.wait(900)
            return ok

        # ---- the page in front of a way: standing, in both styles ------------------------------------------------------------------
        for style in ('family', 'pure'):
            p = Phone(br, {'settings': {'style': style, 'view': '2d'}})
            for way in WAYS:
                check(open_way(p, way), f'{style} {way}: its page opens')
                s = p.ev(PAGE)
                check(s['pic'][0] >= 0 and s['pic'][2] <= s['vw'] and s['pic'][3] - s['pic'][1] >= 120 and s['pic'][3] <= s['vh'], f"{style} {way}: the picture of the riddle lies on the screen {s['pic']}")
                check(s['ink'] > 200, f"{style} {way}: the riddle is drawn in it ({s['ink']})")
                check(s['play'][0] >= 0 and s['play'][2] <= s['vw'] and s['play'][3] <= s['vh'] and s['top'], f"{style} {way}: the button lies on the screen, nothing above it {s['play']}")
                check(s['cta'] and s['paint'] and s['high'] >= 50, f"{style} {way}: it is the golden button of the game ({s['high']} px)")
                check(s['wide'] <= s['vw'], f'{style} {way}: nothing sticks out to the side')
                check(s['steps'] == 4 and s['on'] == 1 and ' 1' in s['count'] and not s['stars'], f"{style} {way}: four steps, medium chosen, riddle 1, no stars yet ({s['count']!r})")
                # another step: another riddle, and it is remembered
                before = p.ev("() => document.querySelector('#scr-fans .fan-count').innerText")
                p.tap('#scr-fans .df-card.df-3')
                p.wait(900)
                s2 = p.ev(PAGE)
                check(s2['on'] == 3 and p.ev(f"() => __g.store.data.steps['{way}']") == 3, f'{style} {way}: « expert » is chosen and kept')
                check(s2['play'][3] <= s2['vh'] and s2['top'], f'{style} {way}: the button is still there after the choice')
                p.tap('#scr-fans .df-card.df-1')
                p.wait(700)
                check(p.ev("() => document.querySelector('#scr-fans .fan-count').innerText") == before, f'{style} {way}: back on medium, its riddle again')
            p.ctx.close()

        # ---- … on a small phone the picture gives way: the button stays on the screen ----------------------------------------------
        for (w, h, lang) in ((360, 640, 'fr-CH'), (360, 640, 'ru-RU'), (360, 604, 'fr-CH'), (320, 568, 'de-DE')):
            p = Phone(br, {}, w=w, h=h, lang=lang)
            for way in WAYS:
                open_way(p, way)
                s = p.ev(PAGE)
                check(s['play'][3] <= s['vh'] and s['top'] and s['pic'][3] - s['pic'][1] >= 96 and s['ink'] > 100, f"small {w}x{h} {lang} {way}: picture and button on the screen without scrolling {s['pic']} {s['play']}")
                check(s['wide'] <= s['vw'], f'small {w}x{h} {lang} {way}: nothing sticks out to the side')
            p.ctx.close()

        # ---- … and lying ----------------------------------------------------------------------------------------------------------
        for (w, h, lang) in ((760, 360, 'fr-CH'), (640, 312, 'fr-CH'), (640, 312, 'de-DE'), (667, 375, 'ru-RU'), (915, 412, 'ar')):
            p = Phone(br, {}, w=w, h=h, lang=lang)
            for way in WAYS:
                open_way(p, way)
                s = p.ev(PAGE)
                check(s['play'][3] <= s['vh'] and s['play'][1] >= 0 and s['top'], f"lying {w}x{h} {lang} {way}: the button is on the screen without scrolling {s['play']}")
                beside = s['play'][0] >= s['look'][2] if lang != 'ar' else s['play'][2] <= s['look'][0]
                check(beside and s['pic'][3] <= s['vh'], f"lying {w}x{h} {lang} {way}: the picture at one side, the button beside it {s['look']} {s['play']}")
                check(s['wide'] <= s['vw'], f'lying {w}x{h} {lang} {way}: nothing sticks out to the side')
            p.ctx.close()

        # ---- a riddle to its end; what is kept over a new start ---------------------------------------------------------------------
        for way in WAYS:
            p = Phone(br, {'steps': {way: 0, 'asked': 1}})
            open_way(p, way)
            p.tap('#scr-fans [data-play]')
            check(p.until(f"__g.ui.current === 'game' && __g.play && __g.play.fan && __g.play.fan.kind === '{way}'", None, 20000), f'{way}: the riddle begins')
            p.wait(1200)
            s = at(p)
            check(s['price'] == 0 and s['budget'] == -1 and s['left'] == s['total'] and s['n'] == 1 and f"0/{s['par']}" in s['tag'], f"{way}: nothing paid yet, the bar shows 0/{s['par']} ({s['tag']!r})")
            if way == 'wind':
                # an arrow against the wind stays
                wrong = next((i for i in s['free'] if i not in s['fit'] and p.ev(XY, i)), None)
                if wrong is not None:
                    touch(p, wrong)
                    p.wait(700)
                    t = at(p)
                    check(t['left'] == s['left'] and t['price'] == 0 and t['wind'] == s['wind'], 'wind: an arrow that does not point with the wind stays, and costs nothing')
                # a breath turns the wind a quarter
                p.tap('#b-undo')
                p.wait(500)
                t = at(p)
                check(t['price'] == 1 and t['wind'] == (s['wind'] + 1) % 4 and f"1/{s['par']}" in t['tag'], f"wind: a breath turns the wind a quarter and is counted ({t['tag']!r})")
            else:
                first = next((i for i in s['fit'] if p.ev(XY, i)), None)
                touch(p, first)
                settle(p, s)
                t = at(p)
                check(t['left'] == s['left'] - 1 and t['last'] == first and t['price'] == 0, 'thread: the first arrow leaves wherever it lies')
                far = next((i for i in t['free'] if i not in t['fit'] and p.ev(XY, i)), None)
                if far is not None:
                    touch(p, far)
                    p.wait(600)
                    u = at(p)
                    check(u['left'] == t['left'] and u['price'] == 0, 'thread: an arrow elsewhere asks first')
                    touch(p, far)
                    settle(p, t)
                    u = at(p)
                    check(u['left'] == t['left'] - 1 and u['price'] == 1 and u['last'] == far, 'thread: touched again, it leaves and the thread is cut once')
            # the hint: an arrow that may leave now; where the wind has to turn first it says so and stays in the pocket
            seen = {'fit': False, 'turn': way != 'wind'}
            moves = 0
            while moves < 400:
                t = at(p)
                if not t or t['done'] or t['over'] or not t['left']:
                    break
                kind = 'fit' if t['fit'] else 'turn'
                if not seen[kind] and t['left'] > 2:
                    p.ev("() => { __g.view.setHint(-1); }")
                    had, gift = p.ev("() => [__g.store.data.hints, !!__g.play.freeHint]")
                    p.tap('#b-hint')
                    p.wait(500)
                    lit, now, note = p.ev("() => [__g.view.hint, __g.store.data.hints, document.querySelector('#h-note').innerText]")
                    if kind == 'fit':
                        check(lit in t['fit'] and now == had - (0 if gift else 1), f"{way}: the hint shows an arrow that may leave now ({lit} of {t['fit']}), for {'the free hint of the board' if gift else 'one hint'} ({had} -> {now})")
                    else:
                        check(lit < 0 and now == had and len(note) > 3, f"wind: nothing points with the wind: the hint says « {note} », shows no arrow and is not spent")
                    seen[kind] = True
                    p.ev("() => { __g.view.setHint(-1); }")
                if not move(p):
                    break
                moves += 1
            check(seen['fit'] and seen['turn'], f'{way}: both kinds of hint were met {seen}')
            check(p.until('__g.ui.modalOpen', None, 15000), f'{way}: the riddle is done after {moves} more moves, its card comes')
            p.wait(1200)
            stars = p.ev(f"() => (__g.store.data.fan.ways || {{}})['{way} 0']")
            check(bool(stars) and 1 <= stars.get('1', 0) <= 3, f'{way}: its stars are written {stars}')
            card = p.ev("() => document.querySelector('#sheet').innerText.replace(/\\s+/g, ' ')")
            check(' 2' in card, f'{way}: the card offers riddle 2 ({card[:70]!r})')
            check(('Souffles : ' if way == 'wind' else 'Coupures : ') in card and '(repère : ' in card, f'{way}: … and says what it has cost, in words that are right for one as for many')
            # riddle 2, left halfway
            p.tap('#sheet .mbtn.primary')
            check(p.until("__g.ui.current === 'game' && !__g.ui.modalOpen && __g.play && __g.play.fan && __g.play.fan.n === 2 && __g.play.board.remaining === __g.play.total", None, 25000), f'{way}: riddle 2 begins')
            p.wait(1500)
            if way == 'wind':
                p.tap('#b-undo')
                p.wait(500)
            for _ in range(4):
                move(p)
            half = at(p)
            check(len(half['gone']) >= 2 and half['price'] >= (1 if way == 'wind' else 0), f"{way}: riddle 2 is under way ({len(half['gone'])} gone, {half['price']} paid)")
            p.ev("() => { __g.showHome(); __g.store.flush(); }")
            p.wait(600)
            p.reload()  # the game is closed and opened again
            kept = p.ev("() => __g.store.data.fan")
            check((kept.get('ways') or {}).get(f'{way} 0', {}).get('1') == stars.get('1'), f"{way}: after a new start the stars are still there {kept.get('ways')}")
            check(half['key'] in (kept.get('wayAt') or {}) or not half['gone'], f"{way}: … and what riddle 2 has cost so far {kept.get('wayAt')}")
            open_way(p, way)
            s = p.ev(PAGE)
            check(' 2' in s['count'] and s['stars'] == str(stars.get('1')), f"{way}: its page shows riddle 2 and the stars won ({s['count']!r}, {s['stars']!r})")
            check(s['on'] == 0, f'{way}: the step chosen is still « easy »')
            p.tap('#scr-fans [data-play]')
            p.until(f"__g.ui.current === 'game' && __g.play && __g.play.fan && __g.play.fan.kind === '{way}'", None, 20000)
            p.wait(1500)
            again = at(p)
            same = again and sorted(again['gone']) == sorted(half['gone']) and again['price'] == half['price'] and again['wind'] == half['wind'] and again['last'] == half['last']
            check(same, f"{way}: riddle 2 goes on where it was left: the arrows gone, the price, the wind, the last arrow ({again and [len(again['gone']), again['price'], again['wind'], again['last']]} / {[len(half['gone']), half['price'], half['wind'], half['last']]})")
            play_out(p)
            check(p.until('__g.ui.modalOpen', None, 15000), f'{way}: … and to its end')
            p.wait(800)
            both = p.ev(f"() => __g.store.data.fan.ways['{way} 0']")
            check(1 <= both.get('2', 0) <= 3 and both.get('1') == stars.get('1') and half['key'] not in (p.ev("() => __g.store.data.fan.wayAt") or {}), f'{way}: two riddles have their stars, nothing is left of the half one {both}')
            p.ctx.close()

        # ---- expert: not one more than the mark ---------------------------------------------------------------------------------------
        for way in WAYS:
            p = Phone(br, {'steps': {way: 3, 'asked': 1}})
            open_way(p, way)
            p.tap('#scr-fans [data-play]')
            p.until(f"__g.ui.current === 'game' && __g.play && __g.play.fan && __g.play.fan.kind === '{way}'", None, 20000)
            p.wait(1200)
            s = at(p)
            check(s['budget'] == s['par'], f"{way} expert: as much as the mark and no more ({s['budget']} / {s['par']})")
            # a player who wastes what he has
            for _ in range(300):
                t = at(p)
                if not t or t['over'] or t['done']:
                    break
                if way == 'wind' and t['price'] < t['budget']:
                    p.tap('#b-undo')
                    settle(p, t, 2500)
                elif way == 'thread' and t['price'] < t['budget'] and any(i not in t['fit'] for i in t['free']) and t['last'] >= 0:
                    aid = next((i for i in t['free'] if i not in t['fit'] and p.ev(XY, i)), None)
                    if aid is None:
                        break
                    touch(p, aid)
                    p.wait(350)
                    touch(p, aid)
                    settle(p, t, 2500)
                elif not move(p):
                    break
            t = at(p)
            check(bool(t) and t['over'] and not t['done'] and t['price'] <= t['budget'], f"{way} expert: spent, nothing fits any more: the riddle is over ({t and [t['price'], t['budget'], t['left']]})")
            check(p.until('__g.ui.modalOpen', None, 8000), f'{way} expert: its card comes')
            p.wait(600)
            p.tap('#sheet .mbtn.primary')
            check(p.until(f"!__g.ui.modalOpen && __g.play && __g.play.fan && __g.play.fan.way && __g.play.fan.way.price === 0 && __g.play.board.remaining === __g.play.total && !__g.play.over", None, 20000), f'{way} expert: « again » gives the whole riddle back, nothing paid')
            p.ctx.close()
        br.close()
    done()


if __name__ == '__main__':
    main()
