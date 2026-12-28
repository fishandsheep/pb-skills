"""A road bicycle, feathered courier and a deforming ribbon rig."""
from math import cos, sin, tau, pi, hypot, sqrt
import bpy
from studio import INK, obj, mesh, loft, oval, path, bar, segment, key

IVORY, GOLD, RUBY = 'fff4ce', 'ffc142', 'eb2655'


def ribbon(parent):
    # Two rows of vertices share weights across each joint.
    rig = obj('Wind rig', bpy.data.armatures.new('Silk'), (-.27,0,0), parent)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    last = None
    for i in range(6):
        bone = rig.data.edit_bones.new(f'Fold{i}')
        bone.head, bone.tail = (-.24*i,0,0), (-.24*(i+1),0,0)
        bone.parent = last
        last = bone
    bpy.ops.object.mode_set(mode='OBJECT')
    verts, faces = [], []
    for j in range(25):
        for k in (-1,1):
            verts.append((-.06*j,.018*j,k*(.085+.026*sin(j*.5))))
        if j:
            a = 2*j
            faces.append((a-2,a-1,a+1,a))
    cloth = mesh('Silk', verts, faces, RUBY, rig, 0)
    for i,bone in enumerate(rig.pose.bones):
        bone.rotation_mode = 'XYZ'
        group = cloth.vertex_groups.new(name=bone.name)
        for j in range(25):
            weight = max(0,1-abs(min(5,max(0,j/4-.5))-i))
            if weight:
                group.add([2*j,2*j+1],weight,'REPLACE')
    cloth.modifiers.new('Skin','ARMATURE').object = rig
    cloth.modifiers.new('Hem','SOLIDIFY').thickness = .025
    return rig


def wheel(root,x):
    pivot = obj('Wheel',pos=(x,0,.62),parent=root)
    for r,color,w in [(.575,INK,.045),(.535,GOLD,.016),(.51,IVORY,.009)]:
        path([(r*cos(tau*i/72),0,r*sin(tau*i/72)) for i in range(72)],color,w,pivot,True)
    for i in range(20):
        a = tau*i/20
        bar((0,.05*(-1)**i,0),(.53*cos(a),0,.53*sin(a)),.006,'927694',pivot)
    bar((0,-.1,0),(0,.1,0),.055,GOLD,pivot)
    oval('Reflector',(.44,0,0),(.055,.025,.08),GOLD,pivot,0)
    return pivot


def build(coat):
    root = obj('Courier')
    wheels = [wheel(root,x) for x in (-.96,.96)]
    hub, seat, stem = (0,0,.61),(-.32,0,1.52),(.72,0,1.45)
    for a,b in [(hub,seat),(seat,stem),(stem,hub),(stem,(.96,0,.62)),
                (seat,(-.96,0,.62)),(hub,(-.96,0,.62)),(stem,(.8,0,1.8))]:
        bar(a,b,.045,'128d89',root)
    oval('Saddle',seat,(.26,.15,.06),INK,root)
    bar((.8,-.44,1.8),(.8,.44,1.8),.04,INK,root)
    oval('Bell',(.8,-.18,1.88),(.08,.08,.08),GOLD,root)
    path([(.17*cos(tau*j/42),-.09,.61+.17*sin(tau*j/42)) for j in range(42)],GOLD,.017,root,True)
    for sign in [-1,1]:
        bar((-.96,-.09,.62+sign*.068),(0,-.09,.61+sign*.17),.012,INK,root)
    body = obj('Spine',parent=root)
    loft('Tailored jacket',[(0,0,.2,.21),(.12,0,.38,.33),(.38,.02,.34,.3),
         (.66,.05,.46,.405),(.86,.1,.4,.36),(.96,.1,.22,.25)],coat,body)
    loft('Waistband',[(.19,0,.38,.35),(.28,.02,.37,.34)],GOLD,body)
    for i in range(4):
        oval('Pinion',(-.39,0,.17+i*.06),(.46,.14,.058),IVORY,body).rotation_euler.y = .15*i
    loft('Neck',[(.78,.1,.22,.21),(1.1,.19,.196,.18),(1.42,.11,.17,.17),
         (1.64,.2,.25,.23)],IVORY,body)
    collar = obj('Collar',pos=(.16,0,1.03),parent=body)
    oval('Knot',(0,0,0),(.32,.32,.145),RUBY,collar)
    rig = ribbon(collar)
    head = obj('Head',pos=(.21,0,1.59),parent=body)
    oval('Crown',(0,0,0),(.415,.37,.4),IVORY,head)
    for j in range(3):
        oval('Crest',(-.31,0,.13+j*.075),(.34,.095,.064),IVORY,head).rotation_euler.y = .27+j*.11
    # Local Z runs along the beak, local X points down.
    for label,color,profile in [
        ('Pouch','f8782a',[(0,.1,.11,.19),(.36,.19,.19,.23),(.85,.13,.11,.15),(1.15,.07,.04,.035)]),
        ('Bill',GOLD,[(0,0,.115,.215),(.48,0,.09,.24),(1.08,.016,.055,.09),(1.19,.08,.045,.02)])]:
        bill = loft(label,profile,color,head)
        bill.location = (.26,0,-.04)
        bill.rotation_euler.y = pi/2
    eyes, limbs = [], []
    for side in (-1,1):
        eye = obj('Eye',pos=(.185,.316*side,.08),parent=head)
        eyes.append(eye)
        oval('Sclera',(0,0,0),(.122,.05,.112),'ffffff',eye)
        oval('Iris',(.045,.038*side,0),(.056,.03,.084),INK,eye)
        oval('Catchlight',(.062,.063*side,.033),(.017,.014,.02),'ffffff',eye,0)
        bar((.045,.326*side,.245),(.315,.281*side,.125),.033,INK,head)
        links = []
        for color,r in [(coat,.128),(IVORY,.1),(INK,.103),(GOLD,.058),(INK,.026)]:
            links.append(loft('Limb',[(0,0,.75*r,.75*r),(.24,0,r,r),
                                      (.84,0,.79*r,.79*r),(1,0,.6*r,.6*r)],color,root,.008))
        shoe = oval('Webbed foot',(0,0,0),(.206,.09,.061),GOLD,root)
        joints = [oval('Elbow',(0,0,0),(.098,)*3,coat,root),
                  oval('Knee',(0,0,0),(.087,)*3,INK,root),
                  oval('Pedal',(0,0,0),(.15,.086,.027),INK,root)]
        limbs.append((side,links,shoe,joints))
    return root,wheels,body,head,eyes,rig,limbs


def bend(a,b,length,sign):
    dx,dz = b[0]-a[0],b[2]-a[2]
    d = hypot(dx,dz)
    if not 0 < d <= 2*length:
        raise ValueError(f'IK reach exceeded: {d} for {length}')
    q = sign*sqrt(length**2-d*d/4)/d
    return (a[0]+dx/2-dz*q, a[1], a[2]+dz/2+dx*q)


def pose(model, frame, t, distance, effort, glance):
    root,wheels,body,head,eyes,rig,limbs = model
    root.location.x = distance
    key(root,frame,'location')
    for wheel_obj in wheels:
        wheel_obj.rotation_euler.y = distance/.62
        key(wheel_obj,frame,'rotation_euler')
    crank = distance/1.14
    hip = (-.32+.024*sin(crank),0,1.57+.027*cos(2*crank))
    lean = .21+.055*sin(crank-.3)+.17*effort
    body.location = hip
    body.rotation_euler.y = lean
    key(body,frame,'location','rotation_euler')
    head.rotation_euler = (0,-lean+.07*sin(crank-.7)+.14*effort,-.52*glance)
    key(head,frame,'rotation_euler')
    for eye in eyes:
        eye.scale.z = 1-.94*max(0,cos(t*2.5-3))**100
        key(eye,frame,'scale')
    for i,bone in enumerate(rig.pose.bones):
        bone.rotation_euler.x = .23*sin(8*t-i*.94)
        key(bone,frame,'rotation_euler')
    for side,links,shoe,joints in limbs:
        shoulder = (hip[0]+.83*sin(lean)+.09,side*.36,hip[2]+.83*cos(lean))
        hand = (.8,side*.36,1.8)
        elbow = bend(shoulder,hand,.598,-1)
        thigh = (hip[0],side*.235,hip[2]+.1)
        foot = (side*.247*sin(crank),side*.235,.68+side*.247*cos(crank))
        knee = bend(thigh,foot,.68,1)
        pedal = (foot[0],foot[1],foot[2]-.07)
        for joint, point in zip(joints,[elbow,knee,pedal]):
            joint.location = point
            key(joint,frame,'location')
        shoe.location = foot
        key(shoe,frame,'location')
        for link,(a,b) in zip(links,[(shoulder,elbow),(elbow,hand),(thigh,knee),(knee,foot),((0,0,.61),pedal)]):
            segment(link,a,b)
            key(link,frame,'location','rotation_quaternion','scale')
