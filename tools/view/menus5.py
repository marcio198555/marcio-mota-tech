"""The menus and dialogs of 5.0: python3 menus5.py [tag] [key=value settings]; sheet _m5<tag>.jpg"""
import sys; sys.path.insert(0, '/home/claude/v5')
import gallery as Q
def run(tag='', w=390, h=844, lang='fr-CH', **st):
    g = Q.G('m5' + tag, w=w, h=h, lang=lang, save={'level': 137, 'hints': 3, 'chests': {str(i): True for i in range(1, 6)}, 'stars': {str(i): 3 if i % 3 else 2 for i in range(1, 137)}}, **st)
    g.shot('worlds', "__g.openLevels()", 1300); g.shot('world', "__g.ui.renderLevels(__g.store.data, 7)", 900); g.shot('daily', "__g.openDaily()", 1200)
    g.shot('stats', "__g.store.data.stats.playMs = 4e7; __g.store.data.stats.arrows = 12345; __g.openStats()", 900); g.shot('missions', "__g.ui.closeModal(false); __g.openMissions()", 900)
    g.shot('trophies', "__g.ui.closeModal(false); __g.openTrophies()", 900); g.ev("document.querySelector('#scr-stats .scroll').scrollTop = 1100"); g.shot('trophies-b', ms=300)
    g.shot('chest', "__g.ui.closeModal(false); __g.progress.chestMoment({ w: 3, hints: 3 }, () => {})", 350); g.shot('chest-open', ms=1500)
    g.ev("__g.ui.closeModal(false); __g.begin('level', 24, 0)"); g.wait(1200); g.ev("(() => { const go = () => { const p = __g.play; if (p.board.remaining) { __g.tap(p.board.bestHint()); setTimeout(go, 60); } }; go(); })()")
    g.p.wait_for_function("document.querySelector('.wstars').classList.contains('on')", timeout=20000); g.shot('win', ms=420); g.shot('win-b', ms=350); g.shot('next', ms=1700)
    g.shot('settings', "__g.openSettings()", 900); g.ev("document.querySelector('#scr-settings .scroll').scrollTop = 620"); g.shot('settings-b', ms=300); g.ev("document.querySelector('#scr-settings .scroll').scrollTop = 1500"); g.shot('settings-c', ms=300)
    g.shot('howto', "__g.howTo()", 1200); g.ev("(() => { for (const k of ['lock']) { __g.store.data.seen[k] = false; } __g.ui.closeModal(false); __g.begin('level', 22, 0); })()"); g.shot('lock-card', ms=2600); g.shot('chooser', "__g.ui.closeModal(false); __g.showHome(); __g.askStyle(undefined, true)", 1500); g.end(cols=8)
if __name__ == '__main__':
    a = sys.argv[1:]; tag = a[0] if a and '=' not in a[0] else ''; kw = dict(x.split('=') for x in a if '=' in x)
    if 'w' in kw: kw['w'] = int(kw['w']); kw['h'] = int(kw['h'])
    run(tag, **kw)
