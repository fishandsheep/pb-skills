"""Run from a scaffolded project. Preview and full builds never share frames."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import wave

from reuse import source_digest, record, restore
from scheduler import checked_render, concurrency
from gpu_check import detect, identity, capacity

PLAN = Path('public/timeline.json')


def validate(plan):
    if plan['mode'] != '3d' or plan['fps'] != 24:
        raise ValueError('Expected 3d at 24 fps')
    end, names = 0, set()
    for scene in plan['scenes']:
        name = scene['id']
        if not re.fullmatch('[a-z][a-z0-9_]*', name) or name in names:
            raise ValueError(f'Invalid or duplicate scene id {name}')
        names.add(name)
        if scene['t0'] != end or scene['t1'] <= end:
            raise ValueError(f'Non-contiguous scene {name}')
        end = scene['t1']
        length = round(end*24)-round(scene['t0']*24)
        cuts = [s['at']*24 for s in scene['shots']]
        if (len(cuts)<2 or cuts[0]!=0 or cuts[-1]>=length or
                cuts != sorted(set(cuts)) or any(c != round(c) for c in cuts)):
            raise ValueError(f'{name} needs distinct frame-aligned shots starting at zero')
    if end != plan['duration'] or end < 5 or round(end*24) != end*24:
        raise ValueError('Check duration and final frame')
    return round(end*24)


def fingerprint(source, renderer, total):
    with wave.open('audio/mix.wav') as audio:
        if (audio.getnchannels(), audio.getframerate(), audio.getnframes()) != (2, 48000, total*2000):
            raise ValueError('Expected a full length 48 kHz stereo mix')
    digest = hashlib.sha256((source + renderer).encode())
    with open('audio/mix.wav', 'rb') as mix:
        for block in iter(lambda: mix.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


def build_audio():
    script = Path('audio/build_audio.py')
    subprocess.run([sys.executable, str(script if script.exists() else 'audio/score.py')], check=True)


def audit(folder, first, last):
    for i in range(first,last):
        file = folder / f'f{i:05d}.png'
        if not file.is_file() or file.stat().st_size < 100:
            raise ValueError(f'Missing or empty {file}')
    # Decode all frames independently, including CRC/decode failures.
    result = subprocess.check_output(['ffmpeg','-v','error','-xerror','-start_number',str(first),
        '-i',str(folder/'f%05d.png'),'-f','framemd5','-'],text=True)
    hashes = [line.split(',')[-1].strip() for line in result.splitlines() if not line.startswith('#')]
    if len(hashes) != last-first or len(set(hashes)) < 2:
        raise ValueError('Incomplete or static sequence')
    duplicates = [i+first for i in range(1,len(hashes)) if hashes[i]==hashes[i-1]]
    print(f'{len(hashes)} decoded frames, adjacent repeats: {duplicates[:30]}')
    return duplicates


def encode(folder, first, last, width):
    seconds = (last-first)/24
    video = folder / 'ride.mp4'
    subprocess.run(['ffmpeg','-v','error','-xerror','-framerate','24','-start_number',str(first),
        '-i',str(folder/'f%05d.png'),'-ss',str(first/24),'-i','audio/mix.wav',
        '-t',str(seconds),'-c:v','libx264','-crf','17','-pix_fmt','yuv420p',
        '-c:a','aac','-b:a','256k','-movflags','+faststart',str(video)],check=True)
    streams = json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames',
        '-show_streams','-of','json',str(video)]))['streams']
    v,a = streams
    if ((v['width'],v['height'],v['codec_name'],v['r_frame_rate'],int(v['nb_read_frames']))
            != (width,width*9//16,'h264','24/1',last-first)
            or (a['codec_name'],a['sample_rate'],a['channels']) != ('aac','48000',2)
            or any(abs(float(s['duration'])-seconds)>.025 for s in streams)):
        raise ValueError('Invalid encoded streams')
    return video


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('stage',choices=['preview','final'])
    parser.add_argument('--start',type=float,default=0)
    parser.add_argument('--review',type=Path)
    parser.add_argument('--gpu', choices=('auto', 'required', 'off'), default='auto',
                        help='Verify NVIDIA graphics use when detected, require it, or skip verification')
    parser.add_argument('--workers', default='auto')
    parser.add_argument('--verify-all', action='store_true')
    parser.add_argument('--reuse', type=Path)
    parser.add_argument('--keep-audio', action='store_true')
    args = parser.parse_args()
    if args.workers != 'auto' and not re.fullmatch('[1-9][0-9]*', args.workers):
        parser.error('workers must be auto or a positive integer')
    if args.reuse and args.stage != 'final':
        parser.error('Only final builds may reuse frames')
    source = source_digest()
    plan = json.loads(PLAN.read_text())
    total = validate(plan)
    if args.stage == 'final':
        first,last,width = 0,total,1920
    else:
        first = round(args.start*24)
        if not 0 <= first <= total-120:
            raise ValueError('Select five seconds within the film')
        last,width = first+120,960
    local = Path.home()/'.local/opt/blender-4.5.9-linux-x64/blender'
    blender = os.getenv('BLENDER') or (str(local) if local.exists() else shutil.which('blender'))
    if not blender:
        raise SystemExit('Set BLENDER to a Blender 4.5 executable')
    renderer = subprocess.check_output([blender, '--version'], text=True)
    cards = detect(args.gpu)
    os.environ['PB_VERIFY_NVIDIA'] = '1' if cards else '0'
    renderer += identity(cards, args.gpu)
    rebuild = args.stage == 'preview' and not args.keep_audio
    if not rebuild:
        stamp = fingerprint(source, renderer, total)
    if args.stage == 'final':
        if not args.review or (args.review/'verified.txt').read_text().strip() != stamp:
            raise ValueError('Render and inspect a preview of these sources first')
    Path('out').mkdir(exist_ok=True)
    dest = Path(tempfile.mkdtemp(prefix=args.stage+'-',dir='out')).resolve()
    print(dest,flush=True)
    reused = restore(args.reuse, dest, plan, renderer) if args.reuse else set()
    workers = args.workers
    if cards:
        peak = 0
        if args.stage == 'final':
            preview = json.loads((args.review / 'report.json').read_text())
            peak = preview['gpu']['sampled_mib']
        limit = capacity(cards, peak)
        pending = sum(s['id'] not in reused and round(s['t0']*24) < last
                      and round(s['t1']*24) > first for s in plan['scenes'])
        if workers == 'auto' and pending:
            # Eevee processes share a graphics device. More VRAM alone does not
            # imply higher throughput (the 4-worker benchmark regressed).
            workers = concurrency('auto', min(pending, limit, 2))
        print(f"NVIDIA {cards[0]['name']}, VRAM worker budget {limit}, requested {workers}", flush=True)
    with ThreadPoolExecutor(max_workers=1) as pool:
        if rebuild:
            audio = pool.submit(build_audio)
        report = checked_render(blender, plan, dest, width, first, last, workers,
                                reused, args.verify_all)
        if rebuild:
            audio.result()
            stamp = fingerprint(source, renderer, total)
    if cards:
        evidence = {p.name.split('.')[0]: json.loads(p.read_text()) for p in dest.glob('*.gpu.json')}
        expected = {s['id'] for s in plan['scenes'] if round(s['t0']*24) < last
                    and round(s['t1']*24) > first} - set(report['reused'])
        if set(evidence) != expected or any(item['index'] not in {c['index'] for c in cards}
                                            for item in evidence.values()):
            raise RuntimeError('NVIDIA verification incomplete')
        report['gpu'] = dict(cards=cards, scenes=evidence, worker_budget=limit,
                             sampled_mib=max((e['sampled_mib'] for e in evidence.values()), default=0))
    if fingerprint(source_digest(), renderer, total) != stamp:
        raise ValueError('Production sources changed while rendering')
    with ThreadPoolExecutor(max_workers=2) as pool:
        audit_job = pool.submit(audit, dest, first, last)
        video = encode(dest, first, last, width)
        duplicates = audit_job.result()
    from video_check import check_video
    check_video(video)
    if args.stage == 'final':
        record(dest, plan, renderer, source=source)
    if fingerprint(source_digest(), renderer, total) != stamp:
        (dest / 'reuse.json').unlink(missing_ok=True)
        raise ValueError('Production sources changed during encoding')
    (dest/'report.json').write_text(json.dumps(dict(first=first,end=last,repeats=duplicates, **report)))
    if args.stage == 'preview':
        (dest/'verified.txt').write_text(stamp)
    print(video)


if __name__ == '__main__':
    main()
