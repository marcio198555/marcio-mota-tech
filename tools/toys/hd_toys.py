"""Where things are on the sculpted characters (hd.py). Coordinates as grid.py shows them (feet at y = -1, 2 high, face to +z; x to the right of the picture).
mid: middle of the body from above (x, z). neck: height, half of its soft zone, z of the pivot. limbs: name -> line (from where it hangs to its tip), r (how thick), soft (where on the line it begins to move), on (body or head).
eyes: left one of the character (+x) first: x, y, half width, half height [, colour of the lid]. mouth: middle of the closed line of the lips x, y, half width, how far it opens [, how deep the line hangs beside its middle (cat: .03, others 0), how high its corners stand (.045)]. lip, tongue, throat: colours; thick: half thickness of the line; teeth: 1 = shows some.
beak (birds, instead of mouth): middle of its line x, y (at the front), half width at its corners, how deep from the tip to the joint, degrees it opens, how much higher the corners stand; gape, tongue: colours.
fur: len, more [(length, a, b, radius, soft)], bald boxes [(y0, y1, x0, x1, z0, z1)], short [(a, b, radius, soft)]: no fur along the line a-b."""
HD = {
    'fox': dict(mid=(-.19, .06), neck=(-.2, .05, .06),
        limbs=dict(tail=dict(line=[(-.02, -.78, -.36), (.38, -.7, -.5), (.44, -.1, -.52), (.78, .06, -.62)], r=.36, soft=(.15, .75), keep=('z', -.2, -.32)),
            earL=dict(line=[(.2, .52, .1), (.36, 1.0, .06)], r=.27, soft=(0, .5), on='head'), earR=dict(line=[(-.58, .52, .1), (-.74, 1.0, .06)], r=.27, soft=(0, .5), on='head'),
            scarf=dict(line=[(-.4, -.34, .5), (-.4, -.62, .52)], r=.15, soft=(-.05, .4), keep=('z', .38, .45))),
        eyes=[(.05, .27, .106, .098), (-.41, .27, .106, .098)], iris='#B0642A', mouth=(-.19, .02, .16, .115, .031, .045),
        fur=dict(len=.05, more=[(.085, (.2, -.7, -.42), (.5, .15, -.55), .4, .1), (.06, (-.75, .05, .2), (-.6, .0, .45), .2, .15), (.06, (.38, .05, .2), (.22, .0, .45), .2, .15)],
            bald=[(-.375, -.15, -.62, .24, -.32, .62), (-.66, -.3, -.54, -.27, .4, .7)],
            short=[((-.19, .13, .8), (-.19, .13, .7), .07, .1), ((.045, .262, .5), (.045, .262, .62), .1, .08), ((-.425, .262, .5), (-.425, .262, .62), .1, .08), ((-.19, .04, .6), (-.19, -.02, .66), .1, .12), ((-.4, -1, .42), (.02, -1, .42), .09, .14), ((.3, .7, .2), (.36, .85, .16), .06, .06), ((-.68, .7, .2), (-.74, .85, .16), .06, .06)])),
    'penguin': dict(mid=(0, 0), neck=(.02, .06, 0),
        limbs=dict(wingL=dict(line=[(.485, -.211, .12), (.822, -.494, .062)], r=.22, soft=(0, .5)), wingR=dict(line=[(-.495, -.261, .134), (-.744, -.469, .132)], r=.22, soft=(0, .5)),
            scarf=dict(line=[(.271, -.018, .447), (.336, -.444, .522)], r=.14, soft=(-.05, .4), keep=('z', .35, .42))),
        eyes=[(.226, .317, .125, .134), (-.224, .314, .125, .134)], iris='#2F6FB5', beak=(-.013, .2, .115, .12, 22, .005, .05), beakhue=9, fur=dict(len=.018, auto=1)),
    'panda': dict(mid=(.05, .06), neck=(-.08, .06, .06),
        limbs=dict(earL=dict(line=[(.387, .706, .1), (.548, .863, 0)], r=.2, soft=(0, .5), on='head'), earR=dict(line=[(-.333, .674, .189), (-.521, .831, -.03)], r=.2, soft=(0, .5), on='head'),
            armL=dict(line=[(.361, -.209, -.022), (.556, -.661, .064)], r=.2, soft=(.05, .5))),
        eyes=[(.274, .329, .11, .105), (-.177, .328, .11, .105)], iris='#6B3A1C', mouth=(.077, .044, .126, .1, .025, .035), fur=dict(len=.035, auto=1)),
    'lion': dict(mid=(.015, .17), neck=(-.19, .06, .17),
        limbs=dict(earL=dict(line=[(.342, .477, .483), (.411, .566, .433)], r=.13, soft=(0, .5), on='head'), earR=dict(line=[(-.347, .46, .501), (-.405, .542, .491)], r=.13, soft=(0, .5), on='head'),
            tail=dict(line=[(.408, -.851, -.004), (.427, -.89, -.79), (.587, -.66, -.754), (.551, -.375, -.851)], r=.2, soft=(.15, .7), keep=('z', -.25, -.45))),
        eyes=[(.215, .231, .105, .106), (-.185, .228, .105, .106)], iris='#8A4E1E', mouth=(.056, -.022, .15, .11, .025, .025), fur=dict(len=.022, auto=1)),
    'frog': dict(mid=(-.06, .05), neck=(-.1, .08, .05), limbs={},
        eyes=[(.455, .732, .17, .18), (-.455, .73, .17, .18)], iris='#B0701C', mouth=(.003, .219, .43, .14, 0, .075)),
    'rabbit': dict(mid=(.05, .26), neck=(-.38, .06, .26),
        limbs=dict(earL=dict(line=[(.32, .339, .417), (.388, .881, .372)], r=.19, soft=(0, .45), on='head'), earR=dict(line=[(-.155, .364, .389), (-.291, .668, .613), (-.439, .421, .733)], r=.19, soft=(0, .45), on='head')),
        eyes=[(.25, -.034, .12, .125, '#DCD3DC'), (-.151, -.017, .12, .125, '#DCD3DC')], iris='#8A5CC8', mouth=(.043, -.241, .125, .09, .015, .033), teeth=1, fur=dict(len=.035, auto=1)),
    'teddy': dict(mid=(.015, -.06), neck=(0, .06, -.06),
        limbs=dict(earL=dict(line=[(.4, .698, .081), (.485, .866, -.053)], r=.19, soft=(0, .5), on='head'), earR=dict(line=[(-.403, .68, .16), (-.558, .823, -.054)], r=.19, soft=(0, .5), on='head'),
            armL=dict(line=[(.337, -.095, -.065), (.607, -.472, .01)], r=.2, soft=(.05, .5)), armR=dict(line=[(-.237, -.141, .317), (-.525, -.442, .053)], r=.2, soft=(.05, .5))),
        eyes=[(.237, .452, .115, .125), (-.207, .451, .115, .125)], iris='#5A3218', mouth=(.032, .183, .111, .1, .025, .033), fur=dict(len=.035, auto=1)),
    'robot': dict(mid=(0, .06), neck=(-.11, .04, .06),
        limbs=dict(armL=dict(line=[(.355, -.248, .02), (.546, -.398, .073), (.605, -.598, .101)], r=.19, soft=(0, .3)), armR=dict(line=[(-.413, -.276, .035), (-.559, -.446, .09), (-.622, -.611, .089)], r=.19, soft=(0, .3)),
            antenna=dict(line=[(.047, .706, .179), (.014, .903, .069)], r=.14, soft=(0, .5), on='head')),
        eyes=[(.182, .387, .115, .148, '#15171D'), (-.19, .384, .115, .148, '#15171D')], screen=1, bulge=.08, white='#4FF0E8', lid='#15171D', mouth=(-.004, .159, .1, .07, 0, .061), lip='#4FF0E8', tongue='#2AB8C0', throat='#0B0D12'),
}

# the figures set up from marked places (film_entries.py)
import json as _json, os as _os
HD.update(_json.load(open(_os.path.dirname(_os.path.abspath(__file__)) + '/hd_film.json')))
