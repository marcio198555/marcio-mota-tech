"""5.0: the card of a set or of a film is closed when something is asked for from outside (shortcut, link) and by « back »."""
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, check, done

with sync_playwright() as pw:
    br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    p = Phone(br, {'settings': {'style': 'family', 'view': '2d'}})

    def shown():
        p.ev("() => __g.openScreen('sets')")
        p.wait(600)
        p.tap('#scr-fans [data-set=world]')
        return p.until("!!document.querySelector('.show')", 'the card of a set opens')

    for what, call in (('the daily shortcut', "fletchOpen('daily')"), ('the home shortcut', "fletchOpen('home')"), ('a play link', "fletchLink('L9')")):
        if shown():
            p.ev(f'() => {{ window.{call}; }}')
            p.wait(600)
            check(p.ev("() => !document.querySelector('.show')"), f'{what}: the card is gone')
    if shown():
        p.back()
        check(p.ev("() => !document.querySelector('.show') && __g.ui.current === 'fans'"), 'back closes the card only')
    p.close()
    br.close()
done()
