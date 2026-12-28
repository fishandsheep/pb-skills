"""Project commands. Run from the generated production directory."""
import argparse
from collections import deque
import json
import math
from pathlib import Path
import re
import subprocess
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent / 'audio'))
from score import CUES, select_cues

TIMELINE = Path('public/timeline.json')
VISUAL = Path('visual-spec.json')
FIELDS = {
    'characters': 'cast action contact pose rider beats',
    'sets': 'location props effects background camera shots rings',
    'audio': 'music quiet sfx contact foley',
}


def read_plan(path):
    text = path.read_text()
    if path.suffix == '.md':
        blocks = re.findall(r'^\x60{3}pb-plan\s*\n(.*?)^\x60{3}\s*$', text, re.M | re.S)
        if len(blocks) != 1:
            raise ValueError('Expected one pb-plan block. For prose use a separate plan.json.')
        text = blocks[0]
    return json.loads(text)


def frame(value):
    if type(value) not in (int, float) or not math.isfinite(value) or abs(value*24-round(value*24)) > 1e-7:
        raise ValueError(f'Expected frame-aligned seconds, got {value}')
    return round(value*24)


def check_cues(scene):
    recipe = scene.get('recipe', {})
    if not isinstance(recipe, dict):
        raise ValueError(f"{scene['id']} expected recipe object")
    if recipe.get('camera', 'wide') not in ('wide', 'push', 'pull', 'follow'):
        raise ValueError(f"{scene['id']} invalid camera")
    if recipe.get('mood', 'sunrise') not in ('sunrise', 'alpine', 'dusk'):
        raise ValueError(f"{scene['id']} invalid mood")
    for cues, kinds, timed in [
        (recipe.get('gestures', []), ('wave', 'nod', 'brake'), True),
        (recipe.get('effects', []), ('ring', 'sparks'), True),
        (scene.get('foley', []), ('bell', 'kick', 'slash'), False),
        (scene.get('rings', []), (), True),
    ]:
        for cue in cues:
            if kinds and cue['kind'] not in kinds:
                raise ValueError(f"{scene['id']} unknown cue {cue['kind']}")
            if not 0 <= cue['at'] < scene['dur'] or (timed and not 0 < cue['dur'] <= scene['dur'] - cue['at'] + 1e-8):
                raise ValueError(f"{scene['id']} cue outside scene")
            if not kinds:
                if frame(cue['dur']) < 1 or len(cue['pos']) != 3:
                    raise ValueError(f"{scene['id']} invalid ring")
                frame(cue['at'])
    for keys in scene.get('beats', {}).values():
        times = [at for at, value in keys]
        if not times or times != sorted(set(times)):
            raise ValueError(f"{scene['id']} expected increasing beat times")


def compile_plan(plan, build):
    mode = '3d' if Path('film.py').exists() else '2d'
    if not build:
        for key in ('fps', 'duration'):
            if key not in plan:
                raise ValueError(f'Missing {key}')
    if plan.setdefault('mode', mode) != mode or plan.setdefault('fps', 24) != 24:
        raise ValueError(f'Expected {mode} at 24 fps')
    if plan.setdefault('bpm', 120) <= 0 or not plan['scenes']:
        raise ValueError('Expected positive bpm and at least one scene')
    seen = set()
    end = 0
    side = plan['scenes'][0].get('stop', 'left')
    for scene in plan['scenes']:
        name = scene['id']
        if not re.fullmatch('[a-z][a-z0-9_]*', name) or name in seen:
            raise ValueError(f'Invalid or duplicate id {name}')
        seen.add(name)
        start = end
        if not build and ('t0' not in scene or (mode == '2d' and 'dur' not in scene)):
            raise ValueError(f'{name} missing timing')
        if build:
            end += frame(scene['dur'])
        else:
            end = frame(scene['t1'])
        if (end <= start or frame(scene.get('t0', start/24)) != start
                or frame(scene.get('t1', end/24)) != end
                or frame(scene.get('dur', (end-start)/24)) != end-start):
            raise ValueError(f'{name} has a gap, overlap or inconsistent duration')
        scene.update(t0=start/24, t1=end/24, dur=(end-start)/24)
        check_cues(scene)
        if mode == '2d':
            if side not in ('left', 'right') or scene.setdefault('stop', side) != side:
                raise ValueError(f'{name} must alternate stop sides')
            facing = 1 if side == 'left' else -1
            if scene.setdefault('flip', facing) != facing:
                raise ValueError(f'{name} expected flip {facing}')
            side = 'right' if side == 'left' else 'left'
        else:
            from beats import expand
            if len(scene['shots']) < 2:
                raise ValueError(f'{name} needs at least two shots')
            for shot in scene['shots']:
                if build:
                    expand(shot)
                for key in ('eye', 'to', 'target'):
                    if len(shot[key]) != 3 or not all(map(math.isfinite, shot[key])):
                        raise ValueError(f'{name} invalid camera {key}')
        if scene.get('music', 'silent') not in (*CUES, 'silent'):
            raise ValueError(f'{name} invalid music')
    if frame(plan.setdefault('duration', end/24)) != end:
        raise ValueError('Total duration mismatch')
    if mode == '3d':
        from produce import validate
        if end < 120:
            raise ValueError('Blender requires at least five seconds')
        validate(plan)
        if not re.fullmatch('[0-9a-fA-F]{6}', plan['coat']):
            raise ValueError('Expected six hex digits for coat')
    for scene, cue in zip(plan['scenes'], select_cues(plan['scenes'])):
        scene['music'] = cue or 'silent'
    return plan


def role_data(plan, role, scene_id):
    fields = ('id t0 t1 dur ' + FIELDS[role]).split()
    if role != 'audio':
        fields.extend(('seed', 'stop', 'flip'))
    rows = []
    for scene in plan['scenes']:
        if scene_id and scene_id != scene['id']:
            continue
        row = {k: scene[k] for k in fields if k in scene}
        if role != 'audio' and 'recipe' in scene:
            keys = ('gestures', 'rider', 'journey') if role == 'characters' else ('mood', 'camera', 'effects')
            row['recipe'] = {k: scene['recipe'][k] for k in keys if k in scene['recipe']}
        rows.append(row)
    if not rows:
        raise ValueError(f'Unknown scene {scene_id}')
    result = dict(fps=plan['fps'], bpm=plan['bpm'], duration=plan['duration'], scenes=rows)
    if role == 'characters' and 'coat' in plan:
        result['coat'] = plan['coat']
    if role != 'audio':
        visual = json.loads(VISUAL.read_text())
        result['visual'] = {k: v for k, v in visual.items() if k not in FIELDS or k == role}
    return result


def audit(path, plan):
    from video_check import check_video
    streams = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-count_frames', '-show_streams', '-of', 'json', path
    ]))['streams']
    video, audio = (next((s for s in streams if s['codec_type'] == kind), {})
                    for kind in ('video', 'audio'))
    frames = frame(plan['duration'])
    if (video.get('codec_name') != 'h264' or video.get('width') != 1920
            or video.get('height') != 1080 or video.get('r_frame_rate') != '24/1'
            or video.get('nb_read_frames') != str(frames)):
        raise ValueError('Expected 1920x1080 H.264 at 24 fps with planned frame count')
    if (audio.get('codec_name') != 'aac' or audio.get('sample_rate') != '48000'
            or audio.get('channels') != 2 or abs(float(audio['duration']) - plan['duration']) > 1/24):
        raise ValueError('Expected full-length stereo AAC at 48 kHz')
    check_video(path)
    print(f'{frames} decoded frames 1920x1080 H.264 24/1 AAC 48000 stereo')


def summarize(path):
    tail = deque(maxlen=12)
    with path.open(errors='replace') as lines:
        for line in lines:
            if re.search(r'renderer|serial|failed:|NVIDIA|Rendering to|\.mp4$|error:', line, re.I):
                tail.append(line.strip()[:240])
    print('\n'.join(tail))


def main():
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(required=True, dest='command')
    commands.add_parser('build').add_argument('spec', type=Path, nargs='?', default=Path('pb-spec.md'))
    commands.add_parser('check').add_argument('video', type=Path, nargs='?')
    commands.add_parser('summary').add_argument('log', type=Path)
    role = commands.add_parser('role')
    role.add_argument('name', choices=FIELDS)
    role.add_argument('scene', nargs='?')
    args = parser.parse_args()
    if args.command == 'summary':
        return summarize(args.log)
    build = args.command == 'build'
    plan = compile_plan(read_plan(args.spec if build else TIMELINE), build)
    if build:
        visual = plan.pop('visual')
        if not isinstance(visual, dict) or not visual:
            raise ValueError('Expected visual settings')
        for path, data in [(VISUAL, visual), (TIMELINE, plan)]:
            path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    elif args.command == 'role':
        print(json.dumps(role_data(plan, args.name, args.scene), ensure_ascii=False))
        return
    else:
        if plan['mode'] == '2d':
            files = ['public/index.html', 'src/theme.js', 'src/main.js', 'src/scene.js',
                     'src/rig.js', 'src/kit.js', 'src/pelican.js', 'src/landscape.js',
                     'audio/build_audio.py'] + [
                f"src/scenes/{s['id']}.js" for s in plan["scenes"] if 'recipe' not in s or s.get("custom")]
        else:
            files = ['film.py', 'art.py', 'studio.py', 'rider.py', 'beats.py']
        files.extend(['audio/score.py', 'audio/audio_kit.py'])
        for name in files:
            if not Path(name).is_file() or not Path(name).stat().st_size:
                raise ValueError(f'Missing or empty {name}')
        if not 100 <= plan['duration'] <= 120:
            print('Outside default 100–120 s range. Confirm intended duration.')
        if args.video:
            audit(args.video, plan)
    print(f"{len(plan['scenes'])} scenes, {plan['duration']} s, {frame(plan['duration'])} frames")


if __name__ == '__main__':
    try:
        main()
    except (ValueError, TypeError, KeyError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(f'FAIL {error}')
