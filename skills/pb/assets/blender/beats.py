"""Optional camera paths, local performance curves and expanding ink rings."""
from math import cos, sin, tau

CAMERAS = {
    'track': ((-3, -10, 2.2), (1, -10, 1.2), (0.18, 0, 1.77)),
    'portrait': ((3.8, -5, 3.35), (2.5, -5, 3.2), (0.65, 0, 2.91)),
    'rise': ((6, -9, 0.94), (1, -10, 2.7), (0.24, 0, 1.77)),
}


def expand(shot):
    if 'preset' in shot:
        eye, to, target = CAMERAS[shot.pop('preset')]
        for field, value in zip(('eye', 'to', 'target'), (eye, to, target)):
            shot.setdefault(field, value)


def track(u, keys):
    for (a, x), (b, y) in zip(keys, keys[1:]):
        if u <= b:
            v = max(0, (u-a)/(b-a))
            return x+(y-x)*v*v*(3-2*v)
    return keys[-1][1]


def performance(t, u, meta):
    beats = meta.get('beats', {})
    effort = beats.get('effort', [(0,0),(.9,-.32),(1.38,1),(2,.4),(3,0),(4.2,.8),(5,0)])
    glance = beats.get('glance', [(0,0),(1.5,0),(1.9,1),(2.8,.8),(3.45,0)])
    return 4*t, track(u, effort), track(u, glance)


def rings(meta):
    from studio import path, key
    for cue in meta.get('rings', []):
        points = [(cos(tau*i/48), 0, sin(tau*i/48)) for i in range(48)]
        ring = path(points, cue.get('color', 'ffcb68'), .025, closed=True)
        ring.location = cue['pos']
        start = round((meta['t0'] + cue['at'])*24)
        length = round(cue['dur']*24)
        for offset in range(-1, length+1):
            scale = 0 if offset in (-1, length) else .15 + offset/length
            ring.scale = (scale,)*3
            key(ring, start+offset, 'scale')
