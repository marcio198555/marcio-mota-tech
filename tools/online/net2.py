"""The pages of the online duel in other clothes: nobody there, no connection, small phone, light, plain, Arabic."""
import sys; sys.path.insert(0, '/home/claude/v5')
from net import Net, sheet
def go(tag, **k):
    n = Net(players=1, **k); p = n.p[0]
    p.evaluate("__g.openScreen('duel')"); p.wait_for_timeout(600); n.shot(0, f'{tag}-hub')
    n.do(0, 'net'); p.wait_for_timeout(400); n.shot(0, f'{tag}-ask'); n.do(0, 'yes'); p.wait_for_timeout(700); n.shot(0, f'{tag}-page')
    n.do(0, 'play'); p.wait_for_timeout(13500); n.shot(0, f'{tag}-nobody'); n.do(0, 'go'); p.wait_for_timeout(4200)
    for _ in range(400):
        if n.state(0) == 'over': break
        p.evaluate('__g.duel.arena && __g.duel.arena.auto()'); p.wait_for_timeout(60)
    p.wait_for_timeout(1800); n.shot(0, f'{tag}-alone')
    p.evaluate('__g.duel.back()'); p.wait_for_timeout(700)
    n.child.kill(); n.do(0, 'play'); p.wait_for_timeout(9000); n.shot(0, f'{tag}-off')
    print(tag, n.state(0)); n.end()
    return [f'{tag}-{x}' for x in ('hub', 'ask', 'page', 'nobody', 'alone', 'off')]
which = sys.argv[1]
if which == 'small': sheet(go('ns', w=320, h=568, theme='light'), 'nx-small', 568 * 2)
if which == 'pure': sheet(go('np', style='pure', w=390, h=780), 'nx-pure', 780)
if which == 'ar': sheet(go('na', lang='ar', w=390, h=780, theme='light'), 'nx-ar', 780)
