"""Original coastal relay. Replace the set and choreography for each production."""
from math import cos, sin, pi
from studio import bar, mesh, path, INK
import beats


def panel(x1,x2,y1,y2,z,color):
    return mesh('Paving',[(x1,y1,z),(x2,y1,z),(x2,y2,z),(x1,y2,z)],[(0,1,2,3)],color,outline=0)


def build(meta):
    beats.rings(meta)
    end = meta['t1']*4+32
    panel(-35,end,-18,18,0,'946492')
    for y in (-2,2):
        panel(-35,end,y,y+.11,.004,'ffcb68')
    for x in range(-24,int(end),4):
        panel(x,x+2,-1.38,-1.29,.005,'ffe3a3')
        bar((x,4,0),(x,4,5),.25,'502657')
        for z in (.22,3.82,4.12):
            bar((x,4,z),(x,4,z+.14),.35,'ffa748')
        path([(x+2+2*cos(i*pi/24),4,4+2*sin(i*pi/24)) for i in range(25)],
             '632057',.22)
        h = 2.6+1.8*sin(x*1.4)
        bar((x,14,0),(x,14,h),1.95,'b94666')
        bar((x,14,h),(x,14,h+.3),2,'fda654')
    bar((-30,3,.7),(end,3,.7),.06,INK)


def performance(t,u,meta):
    return beats.performance(t, u, meta)
