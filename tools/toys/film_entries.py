"""The entries of hd_film.json from the marked places: python3 tools/toys/film_entries.py KEY ... (reads /home/claude/art3d/spots/KEY.json, written by spots.py)."""
import sys, json, os
HERE = os.path.dirname(os.path.abspath(__file__)); F = HERE + '/hd_film.json'; HD = json.load(open(F)) if os.path.exists(F) else {}
IRIS = dict(catface='#4E8A2E', dogface='#6B3A18', koala='#5A3A20', unicorn='#8A4FC0', owl='#C87A12', turtle='#5A3A14', bee='#4A2A12', crab='#3A2412', ladybug='#3A2412', dolphin='#1F5E9C', whale='#2A5F94',
    avocado='#5E6A1E', burger='#7A3E18', fish='#7A2E10', octopus='#7426B8', cactus='#8A4A12', cake='#8A3418', cherries='#8A2E14', cupcake='#6B2814', icecream='#8A2E14', mushroom='#7A4614', pumpkin='#6B3418',
    rose='#8A2410', santa='#2F7FC0', snowman='#2F8FD0', sunflower='#8A4A10', tulip='#A03408', watermelon='#8A2E0C', apple='#7A2E12', ghost='#4A52D8', strawberry='#7A2E12', tree='#2E7A22', camera='#7A3A12', clover='#8A5A10', crown='#7A3A14', gem='#1F6FC0', house='#6B3410', heart='#C02050', donut='#8A2A18', teapot='#7A4010', bell='#6B3410', bus='#6B3410', car='#6B3410', castle='#2F6FC0', gift='#1F6FC0', leaf='#7A4614', mug='#6B2A14', palm='#6B3A14', plane='#1F6FC0', rocket='#1F6FC0', sailboat='#6B3A14', shell='#C02070', ship='#6B3410', soccer='#7A3012', sock='#6B3410', tractor='#8A5A10', train='#7A3010', trophy='#5A2A10', ufo='#1E8A50', pineapple='#3A2412')
FUR = dict(catface=.03, dogface=.03, koala=.035, unicorn=.02, owl=.018, bee=.018)
# kind of limb -> how thick, where it begins to move, whose child
LIMB = dict(ear=(.15, (0, .5), 'head'), ant=(.07, (0, .4), 'head'), arm=(.2, (.05, .5), 'body'), wing=(.22, (0, .5), 'body'), tail=(.2, (.15, .7), 'body'), fin=(.18, (0, .5), 'body'),
    leaf=(.18, (.05, .5), 'body'), flame=(.08, (0, .4), 'body'), cherry=(.12, (0, .4), 'body'), star=(.18, (0, .4), 'body'))
THICK = {'crab earL': .42, 'crab earR': .42, 'cactus armL': .27, 'cactus armR': .27}   # limbs thicker than their kind (a claw cut through the middle tears)
# a crab's claws go as ears do (they sway a little): held like arms, they tear
LINKS = {'crab earL': 1, 'crab earR': 1}
for k in sys.argv[1:]:
    lines = [l for l in open(f'/home/claude/art3d/spots/{k}.json') if l.startswith(k + ' ')]; S = json.loads(lines[-1][len(k) + 1:]); d = dict(mid=S['mid'], limbs={})
    for n, line in S.get('limbs', {}).items():
        kind = next(c for c in LIMB if n.startswith(c)); r, soft, on = LIMB[kind]
        d['limbs'][n] = dict(line=line, r=THICK.get(f'{k} {n}', r), **(dict(links=LINKS[f'{k} {n}']) if f'{k} {n}' in LINKS else {}), soft=soft, **(dict(on=on) if on == 'head' and 'neck' in S else {}))
    for q in ('neck', 'mouth', 'mouth2', 'beak', 'cam'):
        if q in S: d[q] = S[q]
    d['eyes'] = S['eyes']; d['iris'] = IRIS[k]
    if 'beak' in d: d['beakhue'] = 9
    if k in FUR: d['fur'] = dict(len=FUR[k], auto=1)
    HD[k] = d
open(F, 'w').write('{' + ',\n '.join(json.dumps(k) + ': ' + json.dumps(v) for k, v in HD.items()) + '\n}\n')
