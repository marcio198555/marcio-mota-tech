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
}
