"""The flight of every world: "t,x,y,zoom,near;..." (flight.path), the moments of the blinks, and the sounds that go with it (worldsound.py: time, kind, side, words)."""
E=';3.6,.5,.5,1,0'
CAM={
'forest':('0,.22,.79,2.5,.95;1.7,.40,.76,1.75,.6'+E,(.75,2.6)),'meadow':('0,.79,.79,2.4,.9;1.6,.34,.77,1.9,.6'+E,(2.3,)),'lagoon':('0,.56,.80,2.6,.9;1.6,.42,.78,1.8,.6'+E,(.8,2.5)),
'autumn':('0,.24,.79,2.4,.9'+E,(.9,2.7)),'winter':('0,.21,.80,2.4,.8;1.7,.62,.76,1.9,.6'+E,(2.4,)),'candy':('0,.79,.80,2.4,.85;1.6,.32,.77,1.9,.6'+E,(2.2,)),
'ocean':('0,.62,.79,2.4,.9'+E,(.9,2.6)),'space':('0,.79,.21,2.4,.7;1.8,.36,.74,1.8,.6'+E,(2.5,)),'aurora':('0,.72,.80,2.5,.9;1.8,.72,.52,1.7,.4'+E,(.8,)),
'blossom':('0,.22,.21,2.4,.9;1.8,.62,.68,1.6,.5'+E,(2.5,)),'crystal':('0,.60,.21,2.4,.6;1.8,.36,.71,1.8,.6'+E,(2.5,)),'daily':('0,.5,.80,2.2,.8'+E,(.8,2.5)),
'desert':('0,.24,.21,2.4,.9;1.8,.32,.72,1.7,.6'+E,(2.5,)),'glacier':('0,.24,.80,2.6,.9;1.6,.50,.78,1.9,.7'+E,(2.2,2.9)),'jungle':('0,.31,.76,2.6,.9'+E,(.9,2.7)),
'neon':('0,.22,.80,2.5,.9;1.7,.5,.71,1.6,.5'+E,(.8,)),'newyear':('0,.79,.73,2.4,.6;1.8,.5,.72,1.5,.4'+E,(2.5,)),'peaks':('0,.22,.22,2.3,.9;1.8,.62,.72,1.7,.6'+E,(2.5,)),
'picture':('0,.30,.79,2.4,.9;1.7,.62,.77,1.9,.6'+E,()),'rainbow':('0,.79,.79,2.4,.9;1.7,.33,.74,1.7,.6'+E,(2.3,)),'reef':('0,.78,.22,2.3,.8;1.8,.33,.70,1.7,.6'+E,(2.5,)),
'rush':('0,.24,.79,2.4,.9;1.6,.62,.77,1.9,.6'+E,(.8,)),'storm':('0,.24,.43,2.4,.6;1.8,.68,.72,1.8,.6'+E,(2.4,)),'volcano':('0,.25,.79,2.4,.9'+E,(.9,2.7)),'zen':('0,.78,.79,2.3,.9;1.7,.34,.77,1.8,.6'+E,(2.3,)),
}
EVENTS={
'forest':[(0,'crickets',.4,'long'),(0,'wind',-.3,'long soft'),(.8,'giggle',-.4,'soft'),(1.6,'whoosh',.5),(2.3,'leaves',.5),(2.9,'sing',.6,'low soft')],
'meadow':[(0,'wind',0,'long soft'),(0,'crickets',-.5,'long'),(.3,'twinkle',.6,'soft'),(1.5,'whoosh',-.5),(2.3,'sing',-.4,'soft'),(2.8,'boing',.5,'soft')],
'lagoon':[(0,'sea',0,'long'),(.7,'pop',.1,'soft'),(.95,'pop',.2,'soft'),(1.6,'whoosh',-.4),(2.5,'twinkle',-.3,'soft')],
'autumn':[(0,'wind',0,'long'),(.4,'leaves',-.4),(.9,'giggle',-.3,'soft'),(1.7,'whoosh',.4),(2.4,'leaves',.5)],
'winter':[(0,'fire',.5,'long soft'),(.2,'whistle',-.5,'soft'),(1.5,'bell',.1),(1.8,'whoosh',.4),(2.4,'sing',.4,'high soft')],
'candy':[(.2,'pop',.5),(.45,'pop',.6),(.7,'pop',.4),(1.5,'whoosh',-.5),(2.2,'boing',-.4,'soft'),(2.7,'giggle',-.4,'soft')],
'ocean':[(0,'sea',0,'long'),(.7,'splash',.2,'soft'),(1.7,'whoosh',-.3),(2.6,'sing',.2,'high soft')],
'space':[(.1,'glass',.5),(.6,'sing',.5,'high soft'),(1.5,'whoosh',-.6),(2.5,'giggle',-.4,'soft'),(2.9,'twinkle',.2,'soft')],
'aurora':[(0,'wind',0,'long'),(.5,'sing',.3,'low soft'),(1.5,'whoosh',.3),(2.1,'twinkle',-.2),(2.8,'glass',.3)],
'blossom':[(0,'wind',0,'long soft'),(.3,'bell',-.4,'soft'),(1.5,'whoosh',.5),(2.5,'sing',.4,'low soft')],
'crystal':[(.2,'drip',-.4),(.9,'drip',.4),(1.4,'whoosh',-.4),(2.2,'glass',.4),(2.6,'giggle',-.3,'soft')],
'daily':[(0,'wind',0,'long soft'),(.7,'giggle',0,'soft'),(1.7,'whoosh',.3),(2.4,'bell',-.5),(2.9,'twinkle',.3,'soft')],
'desert':[(0,'wind',0,'long'),(.3,'bell',-.4,'soft'),(1.5,'whoosh',.4),(2.5,'sing',-.3,'low')],
'glacier':[(0,'wind',0,'long'),(.5,'crunch',-.5),(.9,'crunch',-.4),(1.5,'whoosh',.4),(2.2,'giggle',.1,'soft'),(2.8,'glass',.4,'soft')],
'jungle':[(0,'crickets',.3,'long'),(0,'sea',.5,'long soft'),(.7,'pop',-.3,'soft'),(1.7,'whoosh',.4),(2.3,'birds',.4,'soft'),(2.9,'drip',-.3)],
'neon':[(0,'rain',0,'long soft'),(.6,'pop',-.4),(.85,'pop',-.3),(1.5,'whoosh',.5),(2.3,'glass',.3),(2.8,'twinkle',-.2,'soft')],
'newyear':[(.2,'bell',.5),(.9,'bell',.5),(1.5,'whoosh',-.4),(2.0,'pop',-.4),(2.3,'pop',.4),(2.6,'giggle',0),(2.9,'twinkle',0)],
'peaks':[(0,'wind',0,'long'),(.4,'fire',-.4,'soft'),(1.5,'whoosh',.5),(2.5,'sing',.4,'low')],
'picture':[(.3,'drip',-.4),(.9,'drip',.2),(1.5,'whoosh',.5),(2.2,'pop',.6,'soft'),(2.8,'twinkle',0)],
'rainbow':[(.2,'bell',.5,'soft'),(.6,'glass',.5),(1.5,'whoosh',-.5),(2.3,'sing',-.4,'high soft'),(2.8,'twinkle',0)],
'reef':[(0,'sea',0,'long soft'),(.4,'bubble',.5),(1.5,'whoosh',-.5),(2.2,'bubble',-.4),(2.7,'sing',-.3,'low soft')],
'rush':[(0,'wind',0,'long soft'),(.5,'engine',-.4),(1.5,'whoosh',.5),(2.2,'boing',.3,'soft'),(2.7,'bell',.5)],
'storm':[(0,'rain',0,'long'),(0,'sea',.3,'long'),(.4,'thunder',-.3),(1.5,'whoosh',.5),(2.4,'giggle',.4,'soft'),(2.7,'splash',.4,'soft')],
'volcano':[(0,'fire',.2,'long'),(.5,'pop',-.2),(.8,'pop',.1),(1.1,'pop',-.3),(1.7,'whoosh',.4),(2.4,'sing',-.3,'high soft'),(2.8,'pop',.1)],
'zen':[(0,'wind',0,'long soft'),(.2,'drip',.4),(1.5,'whoosh',-.4),(2.3,'whistle',-.3,'soft')],
}

def calm(keys):
    """5.0 painted worlds: a quiet camera. Less far in, less through the layers, so that nothing tears"""
    o=[]
    for k in keys.split(';'): t,x,y,z,n=(float(v) for v in k.split(',')); o.append(f'{t:g},{.5+(x-.5)*.86:.3f},{.5+(y-.5)*.80:.3f},{1+(z-1)*.62:.3f},{n*.30:.3f}')
    return ';'.join(o)
CAM={w:(calm(k),b) for w,(k,b) in CAM.items()}
