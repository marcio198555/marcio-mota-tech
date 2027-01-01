"""5.0: « Maîtrise » (mode-long.ts, rules: long.ts), played with real touches: its six pages in both styles, a board of the journey
of the masters, one of the week and one of the endless road to their end; the land that lies behind each of them (its own, not
the land of a feast); what is kept when the game is closed and opened again; the difficulty the statistics count it under.

Usage: python3 tools/e2e_long.py
"""
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, check, done

XY = """(id) => { const p = __g.play; const a = p.board.get(id); const w = p.level.w; const c = a.cells[a.cells.length - 1];
  const r = document.getElementById('board').getBoundingClientRect();
  const x = r.left + __g.view.sx((c % w) + 0.5), y = r.top + __g.view.sy(Math.floor(c / w) + 0.5);
  const top = document.elementFromPoint(x, y); return top && top.tagName === 'CANVAS' ? [x, y] : null; }"""
AT = """() => { const p = __g.play; return p && p.long ? { key: p.key, kind: p.long.kind, at: p.long.at, i: p.long.i, step: p.long.step, land: p.long.land, left: p.board.remaining, total: p.total,
  done: p.done, over: p.over, hearts: p.hearts, title: document.querySelector('#hud-top').innerText.replace(/\\s+/g, ' ').trim() } : null; }"""
PAGE = """() => { const s = document.querySelector('#scr-fans'); const l = s.querySelector('.lg');
  return { page: s.dataset.page, kind: l ? [...l.classList].find((c) => c.startsWith('lg-p-')) : '', words: s.innerText.replace(/\\s+/g, ' ').trim(), wide: document.documentElement.scrollWidth, vw: innerWidth,
    cards: s.querySelectorAll('.lg-card').length, worlds: s.querySelectorAll('.lg-world').length, shut: s.querySelectorAll('.lg-world.shut').length, steps: s.querySelectorAll('.df-card').length,
    tiles: s.querySelectorAll('[data-go="board"]').length, seven: s.querySelectorAll('[data-go="seven"]').length, on: s.querySelectorAll('[data-go="on"]').length,
    low: Math.min(...[...s.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height).filter((h) => h > 0)) }; }"""
# the land behind the board, and the one its run names (the music asks the same question and had it right)
LAND = "() => [__g.ground, __g.pieceOf(), __g.pieceOf('level', 1), __g.pieceOf('daily', 0, 0), (__g.fxKey || '').split(':')[1] || '']"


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

        def card_away(p):
            """A card that teaches a new kind of arrow lies over the board: the player reads it and closes it."""
            for _ in range(4):
                if not p.ev("__g.ui.modalOpen") or p.ev("!!(__g.play && __g.play.done)"):
                    return
                p.tap('#sheet .mbtn.primary')
                p.wait(700)

        def play_out(p, most=500):
            n = 0
            while n < most:
                s = at(p)
                if not s or s['done'] or s['over'] or not s['left']:
                    break
                card_away(p)
                ids = p.ev("() => { const p = __g.play; const b = p.board.bestHint(); return [b, ...p.board.freeArrows()].filter((i) => i !== undefined && i >= 0 && p.board.canLeave(i)); }")
                if not any(touch(p, i) for i in ids):
                    p.ev("() => __g.view.fit && __g.view.fit()")
                    p.wait(400)
                    if not any(touch(p, i) for i in ids):
                        break
                p.until(f"!__g.play || __g.play.done || __g.play.over || __g.play.board.remaining < {s['left']} || __g.play.key !== '{s['key']}'", None, 6000)
                p.wait(90)
                n += 1
            return n

        def open_page(p, page):
            p.ev(f"() => __g.long.open('{page}')")
            ok = p.until(f"__g.ui.current === 'fans' && document.querySelector('#scr-fans').dataset.page === 'long' && !!document.querySelector('#scr-fans .lg-p-{page}')", None, 15000)
            p.wait(600)
            return ok

        # ---- the pages, in both styles --------------------------------------------------------------------------------------------
        for style in ('family', 'pure'):
            p = Phone(br, {'level': 164, 'wins': 163, 'settings': {'style': style, 'view': '2d'}})
            check(open_page(p, 'hub'), f'{style}: « Maîtrise » opens')
            s = p.ev(PAGE)
            check(s['cards'] == 4 and s['wide'] <= s['vw'] and '0/600' in s['words'] and '0/7' in s['words'], f"{style} hub: four ways, their counts, nothing sticks out ({s['words'][:80]!r})")
            for page, want in (('master', 'worlds'), ('week', 'seven'), ('road', 'on'), ('tour', None)):
                p.tap(f'#scr-fans [data-go="{page}"]')
                check(p.until(f"!!document.querySelector('#scr-fans .lg-p-{page}')", None, 8000), f'{style}: the card of « {page} » opens its page')
                p.wait(500)
                s = p.ev(PAGE)
                n = {'worlds': 20, 'seven': 7, 'on': 1}.get(want)
                check(s['wide'] <= s['vw'] and len(s['words']) > 40 and (want is None or s[want] == n) and (page == 'tour' or s['steps'] == 4), f"{style} {page}: its page is whole ({want}: {s.get(want)}, steps {s['steps']})")
                if page == 'master':
                    check(s['shut'] == 19, f"{style} master: the first world is open, the others wait ({s['shut']} shut)")
                    p.tap('#scr-fans .lg-world:not(.shut)')
                    check(p.until("!!document.querySelector('#scr-fans .lg-p-world')", None, 8000), f'{style} master: its world opens')
                    p.wait(400)
                    s = p.ev(PAGE)
                    check(s['tiles'] == 30 and s['wide'] <= s['vw'], f"{style} world: thirty boards ({s['tiles']})")
                    p.tap('#scr-fans [data-back]')
                    check(p.until("!!document.querySelector('#scr-fans .lg-p-master')", None, 8000), f'{style} world: back leads to the journey')
                p.tap('#scr-fans [data-back]')
                check(p.until("!!document.querySelector('#scr-fans .lg-p-hub')", None, 8000), f'{style} {page}: back leads to « Maîtrise »')
                p.wait(300)
            p.tap('#scr-fans [data-back]')
            check(p.until("__g.ui.current === 'home'", None, 8000), f'{style}: … and from there home')
            p.ctx.close()

        # ---- a board of each kind: its land, its end, what is kept ------------------------------------------------------------------
        # (fifteen boards of the first world are done: the second one is open)
        LONG = {'master': {'1.0': '3' * 15 + '0' * 15}, 'week': {}, 'road': {}, 'arrows': 0}
        p = Phone(br, {'level': 164, 'wins': 163, 'steps': {'master': 0, 'asked': 1}, 'long': LONG, 'hints': 9})
        feast = None
        for kind, world, sel in (('master', 1, '[data-go="board"][data-n="15"]'), ('master', 2, '[data-go="board"][data-n="0"]'), ('week', 0, '[data-go="seven"][data-n="0"]'), ('road', 0, '[data-go="on"]')):
            name = f'{kind} {world}' if world else kind
            if kind == 'master':
                p.ev(f"() => {{ __g.long.world = {world}; __g.long.open('world'); }}")
            else:
                open_page(p, kind)
            p.wait(600)
            steps_before = p.ev("() => JSON.stringify((__g.store.data.stats.steps || [[0], [0], [0], [0]]).map((r) => r[0]))")
            p.tap(f'#scr-fans {sel}')
            check(p.until("__g.ui.current === 'game' && __g.play && !!__g.play.long", None, 20000), f'{name}: its board begins')
            p.wait(1500)
            card_away(p)
            s = at(p)
            land = p.ev(LAND)
            feast = land[3]
            check(land[0] == land[1] and land[4] == land[1] and land[0] != feast, f"{name}: the land of its run lies behind it ({land[0]}; its run: {land[1]}; not « {feast} », the land of a feast)")
            if kind == 'master':
                want = p.ev(f"() => __g.pieceOf('level', {1 + (world - 1) * 20})")
                check(land[0] == want, f'{name}: … the land of world {world} ({want})')
            check(s['step'] == 0 and s['left'] == s['total'] and len(s['title']) > 3, f"{name}: on « easy », whole, with its name ({s['title']!r})")
            moves = play_out(p)
            check(p.until('__g.ui.modalOpen && __g.play && __g.play.done', None, 15000), f'{name}: done after {moves} moves, its card comes')
            p.wait(900)
            L = p.ev("() => __g.store.data.long")
            if kind == 'master':
                row = L['master'].get(f'{world}.0', '')
                i = 15 if world == 1 else 0
                check(len(row) > i and row[i] in '123', f'{name}: its stars are written ({row})')
            elif kind == 'week':
                check(any(v[:1] in ('1', '2', '3') for v in L['week'].values()), f"{name}: its stars are written ({L['week']})")
            else:
                check(L['road'].get('0') == 1 and L['arrows'] == s['total'], f"{name}: the road goes on at board 2, its arrows are counted ({L['road']}, {L['arrows']})")
            steps_after = p.ev("() => JSON.stringify((__g.store.data.stats.steps || [[0], [0], [0], [0]]).map((r) => r[0]))")
            a, b = eval(steps_before), eval(steps_after)
            check(b[0] == a[0] + 1 and b[1:] == a[1:], f'{name}: the statistics count the board under « easy », the step it was played on ({a} -> {b})')
            # the card leads on, or back to the page of the run
            p.ev("() => __g.ui.closeModal(true)")
            check(p.until("__g.ui.current === 'fans' && document.querySelector('#scr-fans').dataset.page === 'long'", None, 10000), f'{name}: closing the card leads back to its page')
            p.wait(400)
        # closed and opened again
        before = p.ev("() => JSON.stringify(__g.store.data.long)")
        p.ev("() => { __g.showHome(); __g.store.flush(); }")
        p.wait(500)
        p.reload()
        after = p.ev("() => JSON.stringify(__g.store.data.long)")
        check(before == after and '"road":{"0":1}' in after.replace(' ', ''), f'after a new start everything is still there ({after[:120]})')
        open_page(p, 'hub')
        s = p.ev(PAGE)
        check('17/600' in s['words'] and '1/7' in s['words'], f"« Maîtrise » shows it ({s['words'][:110]!r})")
        # a board left halfway goes on where it was, also after a new start
        p.ev("() => { __g.long.world = 2; __g.long.open('world'); }")
        p.wait(600)
        p.tap('#scr-fans [data-go="board"][data-n="1"]')
        p.until("__g.ui.current === 'game' && __g.play && !!__g.play.long && __g.play.long.i === 1", None, 20000)
        p.wait(1300)
        card_away(p)
        play_out(p, 4)
        half = p.ev("() => ({ key: __g.play.key, gone: [...__g.play.gone], left: __g.play.board.remaining })")
        check(len(half['gone']) >= 3, f"a board of the masters is under way ({len(half['gone'])} arrows gone)")
        p.ev("() => { __g.showHome(); __g.store.flush(); }")
        p.wait(500)
        p.reload()
        p.ev("() => { __g.long.world = 2; __g.long.open('world'); }")
        p.wait(600)
        p.tap('#scr-fans [data-go="board"][data-n="1"]')
        p.until("__g.ui.current === 'game' && __g.play && !!__g.play.long && __g.play.long.i === 1", None, 20000)
        p.wait(1300)
        again = p.ev("() => ({ key: __g.play.key, gone: [...__g.play.gone], left: __g.play.board.remaining })")
        check(again['key'] == half['key'] and sorted(again['gone']) == sorted(half['gone']) and again['left'] == half['left'], f"… and goes on where it was left after a new start ({len(again['gone'])} gone, {again['left']} left)")
        land = p.ev(LAND)
        check(land[0] == land[1] and land[0] != land[3], f'… in its land ({land[0]})')
        p.ctx.close()
        br.close()
    done()


if __name__ == '__main__':
    main()
