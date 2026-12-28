"""Build one scene at a time and bake poses for arbitrary frame access."""
from pathlib import Path
import json
import os
import random
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
import bpy
from gpu_check import monitor
from mathutils import Vector
import studio
import rider
import art


def build(plan, meta):
    random.seed(meta['id'])
    scene = studio.setup()
    start, end = round(meta['t0']*24), round(meta['t1']*24)
    scene.frame_start, scene.frame_end = start, end-1
    model = rider.build(plan['coat'])
    art.build(meta)
    camera = scene.camera
    for f in range(start,end):
        t, u = f/24, (f-start)/24
        distance, effort, glance = art.performance(t,u,meta)
        rider.pose(model,f,t,distance,effort,glance)
        shots = meta['shots']
        index = max(i for i,s in enumerate(shots) if s['at'] <= u)
        shot = shots[index]
        stop = shots[index+1]['at'] if index+1<len(shots) else (end-start)/24
        p = (u-shot['at'])/(stop-shot['at'])
        origin = Vector((distance,0,0))
        camera.location = origin+Vector(shot['eye']).lerp(Vector(shot['to']),p)
        direction = origin+Vector(shot['target'])-camera.location
        camera.rotation_euler = direction.to_track_quat('-Z','Y').to_euler()
        camera.rotation_euler.rotate_axis('Z',shot.get('roll',0))
        studio.key(camera,f,'location','rotation_euler')
    return scene


def claim_jobs(queue, scenes):
    if queue is None:
        yield from scenes
        return
    # Unlink is atomic. A crashed worker fails the batch, never reassign a
    # potentially half-written scene within the same output directory.
    for meta in sorted(scenes, key=lambda s: s['t1'] - s['t0'], reverse=True):
        try:
            (queue / meta['id']).unlink()
        except FileNotFoundError:
            continue
        yield meta


if __name__ == '__main__':
    plan_file, dest, width, first, last, *options = sys.argv[sys.argv.index('--')+1:]
    plan = json.loads(Path(plan_file).read_text())
    queue = Path(options[0]) if options and options[0] else None
    samples = json.loads(options[1]) if len(options) > 1 else None
    for meta in claim_jobs(queue, plan['scenes']):
        a,b = max(round(meta['t0']*24),int(first)),min(round(meta['t1']*24),int(last))
        if b <= a:
            continue
        scene = build(plan,meta)
        scene.render.resolution_percentage = 100
        scene.render.resolution_x = int(width)
        scene.render.resolution_y = int(width)*9//16
        if int(width)<1920:
            scene.eevee.taa_render_samples = 3
        scene.frame_start, scene.frame_end = a,b-1
        scene.render.filepath = '//f#####'
        scene.frame_set(a)
        bpy.ops.wm.save_as_mainfile(filepath=str(Path(dest).resolve()/(meta['id']+'.blend')))
        probe = None
        if os.environ.get('PB_VERIFY_NVIDIA') == '1':
            probe = monitor(Path(dest), meta['id'])
            bpy.app.handlers.render_write.append(probe)
        try:
            if samples is None:
                bpy.ops.render.render(animation=True)
            else:
                for frame in samples:
                    if a <= frame < b:
                        scene.frame_start = scene.frame_end = frame
                        scene.frame_set(frame)
                        bpy.ops.render.render(animation=True)
        finally:
            if probe:
                bpy.app.handlers.render_write.remove(probe)
        if probe and not (Path(dest) / (meta['id'] + '.gpu.json')).is_file():
            raise RuntimeError('No NVIDIA graphics context verified for ' + meta['id'])
