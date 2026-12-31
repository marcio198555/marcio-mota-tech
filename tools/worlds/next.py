"""python3 next.py WORLD NIGHT DAY : prints the tasks that follow an accepted pair (enlarge both, eyes shut), for paint/todo.txt"""
import sys; sys.path.insert(0,'/home/claude/team/worlds'); import life
WHO={'forest':'fox','meadow':'sheep','lagoon':'crab','desert':'camel','glacier':'penguin','volcano':'dino','ocean':'duck','autumn':'hedgehog','winter':'giraffe','candy':'frog','space':'mouse','blossom':'koala','rainbow':'unicorn','zen':'panda','daily':'moon','newyear':'dogface','rush':'turtle','aurora':'moose','jungle':'chameleon','reef':'teapot','crystal':'mole','peaks':'yeti','storm':'kitten'}
ASLEEP={'meadow','winter'}   # their figure has its eyes shut: there the second picture has them open
def lines(w,n,d,head=None):
    L=[f'{n}-big after={n} big {n}',f'{d}-big after={d} big {d}']; h=head or life.L[w].get('head')
    if w in WHO and h:
        x,y,r=h; q=f'{WHO[w]}-{"open" if w in ASLEEP else "shut"}'; import os
        if os.path.exists(f'/home/claude/team/worlds/paint/prompts/who/{q}.txt'): L+=[f'{i}-eyes after={i} ROW=old eyes {i} {q} {x/540:.4f} {y/1080:.4f} {r*3.4/540:.4f} 11' for i in (n,d)]
    return L
if __name__=='__main__': print('\n'.join(lines(*sys.argv[1:4])))
