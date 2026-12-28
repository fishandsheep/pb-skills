"""Blender 4.5 Eevee model tools. X forward, Z up, camera on negative Y."""
import math
from functools import lru_cache
from math import cos, sin, tau
import bpy
from mathutils import Vector

INK = '180e32'


def rgb(hex_color):
    return tuple((v / 255 / 12.92 if v <= 10 else ((v / 255 + .055) / 1.055) ** 2.4)
                 for v in bytes.fromhex(hex_color)) + (1,)


@lru_cache(None)
def paint(color, flat=False, receive_shadows=False):
    material = bpy.data.materials.new(color)
    material.use_nodes = True
    material.use_backface_culling = True
    tree = material.node_tree
    tree.nodes.clear()
    emit = tree.nodes.new('ShaderNodeEmission')
    emit.inputs[0].default_value = rgb(color)
    if not flat:
        diffuse = tree.nodes.new('ShaderNodeBsdfDiffuse')
        convert = tree.nodes.new('ShaderNodeShaderToRGB')
        ramp = tree.nodes.new('ShaderNodeValToRGB')
        tree.links.new(diffuse.outputs[0], convert.inputs[0])
        if receive_shadows:
            tree.links.new(convert.outputs[0], ramp.inputs[0])
        else:
            normal = tree.nodes.new('ShaderNodeNewGeometry')
            dot = tree.nodes.new('ShaderNodeVectorMath')
            dot.operation = 'DOT_PRODUCT'
            dot.inputs[1].default_value = (.45,-.64,.62)
            tree.links.new(normal.outputs['Normal'], dot.inputs[0])
            tree.links.new(dot.outputs['Value'], ramp.inputs[0])
        r = ramp.color_ramp
        r.interpolation = 'CONSTANT'
        r.elements.remove(r.elements[1])
        for value, light in [(0, (.24,.16,.42)), (.28, (.68,.52,.75)), (.58, (1,1,1))]:
            stop = r.elements.new(value) if value else r.elements[0]
            stop.color = tuple(v * k for v, k in zip(rgb(color), light)) + (1,)
        tree.links.new(ramp.outputs[0], emit.inputs[0])
    output = tree.nodes.new('ShaderNodeOutputMaterial')
    tree.links.new(emit.outputs[0], output.inputs[0])
    return material


def obj(name, data=None, pos=(0,0,0), parent=None):
    item = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(item)
    item.parent = parent
    item.location = pos
    return item


def mesh(name, verts, faces, color, parent=None, outline=.014, smooth=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    item = obj(name, data, parent=parent)
    data.materials.append(paint(color, color == INK, name == 'Paving'))
    for poly in data.polygons:
        poly.use_smooth = smooth
    if outline:
        data.materials.append(paint(INK, True))
        shell = item.modifiers.new('Ink silhouette', 'SOLIDIFY')
        shell.thickness = outline*1.38
        shell.offset = 1
        shell.use_flip_normals = True
        shell.material_offset = 1
        shell.use_rim = False
    return item


def loft(name, rings, color, parent=None, outline=.014, n=20):
    """Cross sections (z, center x, x radius, y radius), bottom to top."""
    vertices = [(x+a*cos(tau*j/n), b*sin(tau*j/n), z)
                for z,x,a,b in rings for j in range(n)]
    faces = [tuple(reversed(range(n))), tuple(range(len(vertices)-n,len(vertices)))]
    for i in range(len(rings)-1):
        for j in range(n):
            a, b = i*n+j, i*n+(j+1)%n
            faces.append((a,b,b+n,a+n))
    return mesh(name, vertices, faces, color, parent, outline)


def oval(name, pos, size, color, parent=None, outline=.012):
    a,b,c = size
    angles = [(i-6)*math.pi/12 for i in range(13)]
    item = loft(name, [(c*sin(u),0,a*max(.003,cos(u)),b*max(.003,cos(u)))
                       for u in angles], color, parent, outline)
    item.location = pos
    return item


def segment(item, a, b):
    delta = Vector(b)-Vector(a)
    item.location = a
    item.rotation_mode = 'QUATERNION'
    item.rotation_quaternion = delta.to_track_quat('Z','Y')
    item.scale.z = delta.length


def bar(a, b, radius, color, parent=None, name='Tube'):
    item = loft(name, [(0,0,radius,radius),(1,0,radius,radius)], color, parent, 0, 10)
    segment(item,a,b)
    return item


def path(points, color, radius, parent=None, closed=False):
    curve = bpy.data.curves.new('Contour','CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = 2
    line = curve.splines.new('POLY')
    line.points.add(len(points)-1)
    for pt, co in zip(line.points,points):
        pt.co = (*co,1)
    line.use_cyclic_u = closed
    curve.materials.append(paint(color, color == INK))
    return obj('Contour',curve,parent=parent)


def key(item, frame, *fields):
    for field in fields:
        item.keyframe_insert(data_path=field, frame=frame)


def setup():
    paint.cache_clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.eevee.taa_render_samples = 8
    scene.view_settings.view_transform = 'Standard'
    scene.render.fps = 24
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.world = bpy.data.worlds.new('Sky')
    scene.world.use_nodes = True
    sky = scene.world.node_tree
    sky.nodes['Background'].inputs[0].default_value = rgb('ffbf79')
    sky.links.new(sky.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],
                  sky.nodes['Background'].inputs['Strength'])
    light = bpy.data.lights.new('Hard key', 'SUN')
    light.energy = 4.1
    light.angle = .003
    obj('Sun',light).rotation_euler = (.55,.65,-.2)
    camera = obj('Camera',bpy.data.cameras.new('Camera'))
    camera.data.lens = 48
    scene.camera = camera
    return scene
