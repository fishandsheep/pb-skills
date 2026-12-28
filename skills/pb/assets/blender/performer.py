"""An original humanoid courier. Art-direct costume, silhouette and acting per role."""
from math import sin
from studio import obj, loft, oval, bar, key, segment, INK
from rider import bend


def build(pos, coat='b42953', skin='b86240', hair='271137'):
    root = obj('Runner',pos=pos)
    torso = obj('Center of mass',parent=root)
    loft('Fitted vest',[(0,0,.19,.145),(.18,0,.18,.13),(.42,0,.285,.166),
         (.54,0,.31,.13),(.62,0,.09,.105)],coat,torso)
    loft('Sash',[(.06,0,.204,.155),(.14,0,.2,.148)],'ffa826',torso)
    bar((0,0,.56),(0,0,.75),.085,skin,torso)
    face = obj('Jaw pivot',pos=(0,0,.68),parent=torso)
    loft('Cheekbones',[(0,0,.055,.093),(.065,0,.13,.145),(.19,0,.151,.144),
         (.29,0,.122,.125),(.32,0,.03,.04)],skin,face)
    loft('Hair',[(.218,0,.158,.15),(.31,.01,.178,.168),(.41,.1,.127,.112),
         (.475,.2,.01,.01)],hair,face)
    oval('Mouth',(0,-.136,.063),(.041,.011,.009),INK,face,0)
    limbs = []
    for side in (-1,1):
        oval('Eye',(.064*side,-.136,.149),(.046,.012,.021),'ffefbb',face,.003)
        oval('Pupil',(.053*side,-.147,.148),(.014,.008,.016),INK,face,0)
        bar((.022*side,-.156,.162),(.128*side,-.106,.206),.012,hair,face)
        links = []
        for color,r in [(coat,.079),(skin,.065),(INK,.092),(INK,.067)]:
            links.append(loft('Taper',[(0,0,r*.8,r*.8),(.26,0,r,r),(.9,0,r*.69,r*.69),
                         (1,0,r*.61,r*.61)],color,root,.006))
        fist = oval('Fist',(0,0,0),(.067,.065,.085),skin,root)
        foot = (side*.255,-.08*side,.07)
        oval('Boot',foot,(.088,.164,.07),hair,root)
        limbs.append((side,links,foot,fist))
    return torso,face,limbs


def pose(actor, frame, t, reach):
    """Raise one arm toward the camera. Animate reach between 0 and 1."""
    torso,face,limbs = actor
    z = .89-.1*sin(reach*3.14159)
    torso.location = (.08*reach,0,z)
    torso.rotation_euler.y = -.12*reach
    face.rotation_euler.z = .27*sin(2*t)
    key(torso,frame,'location','rotation_euler')
    key(face,frame,'rotation_euler')
    for side,links,foot,fist in limbs:
        hip = (.08*reach+side*.115,foot[1],z)
        knee = bend(hip,foot,.445,side)
        shoulder = (side*.256,0,z+.52+.03*side*reach)
        a = reach if side==1 else 0
        hand = (side*(.38+.24*a),-.12,z+.11+.7*a)
        elbow = bend(shoulder,hand,.287,side)
        fist.location = hand
        key(fist,frame,'location')
        for link,(p,q) in zip(links,[(shoulder,elbow),(elbow,hand),(hip,knee),(knee,foot)]):
            segment(link,p,q)
            key(link,frame,'location','rotation_quaternion','scale')
