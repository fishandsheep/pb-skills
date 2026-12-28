"""Dispatch whole scenes to persistent Blender processes and verify their output."""
from concurrent.futures import ThreadPoolExecutor
import os
from pathlib import Path
import json
import subprocess
import tempfile


def concurrency(request, count):
    if request != 'auto':
        return min(int(request), count)
    cores = len(os.sched_getaffinity(0)) if hasattr(os, 'sched_getaffinity') else os.cpu_count() or 1
    limit = min(count, max(1, cores // 4))
    memory = Path('/proc/meminfo')
    if memory.exists():
        for line in memory.read_text().splitlines():
            if line.startswith('MemAvailable:'):
                limit = min(limit, max(1, int(line.split()[1]) // (3 * 1024**2)))
    return max(n for n in (1, 2, 4, 6) if n <= limit)


def samples(plan, first, last):
    frames = set()
    for scene in plan['scenes']:
        start = round(scene['t0'] * 24)
        a, b = max(start, first), min(round(scene['t1'] * 24), last)
        if a < b:
            frames.update((a, (a + b) // 2, b - 1))
            for shot in scene['shots'][1:]:
                cut = start + round(shot['at'] * 24)
                frames.update(i for i in (cut - 1, cut) if a <= i < b)
    return sorted(frames)


def render(blender, plan, dest, width, first, last, workers, reused=(), checks=None):
    scenes = [s for s in plan['scenes'] if s['id'] not in reused
              and round(s['t0'] * 24) < last and round(s['t1'] * 24) > first]
    if not scenes:
        return 0
    count = concurrency(workers, len(scenes))
    command = [blender, '-b', '--factory-startup', '--python-exit-code', '1',
               '-P', 'film.py', '--', 'public/timeline.json', str(dest),
               str(width), str(first), str(last)]
    if count == 1 and not reused:
        if checks is not None:
            command.extend(['', json.dumps(checks)])
        subprocess.run(command, check=True)
        return 1
    with tempfile.TemporaryDirectory(dir=dest) as queue:
        for scene in scenes:
            (Path(queue) / scene['id']).touch()
        with ThreadPoolExecutor(max_workers=count) as pool:
            jobs = [pool.submit(subprocess.run, command + [queue], check=True)
                    for _ in range(count)]
            for job in jobs:
                job.result()
        if any(Path(queue).iterdir()):
            raise RuntimeError('Unclaimed scenes')
    return count


def pixels(folder, frames):
    # Decode only selected PNGs in frame order. Ignore embedded Blender metadata.
    with tempfile.TemporaryDirectory(dir=folder) as temp:
        for n, i in enumerate(frames):
            os.link(folder / f'f{i:05d}.png', Path(temp) / f'{n}.png')
        data = subprocess.check_output([
            'ffmpeg', '-v', 'error', '-xerror', '-i', str(Path(temp) / '%d.png'),
            '-pix_fmt', 'rgb24', '-f', 'framehash', '-'], text=True)
    hashes = [line.split(',')[-1] for line in data.splitlines() if not line.startswith('#')]
    if len(hashes) != len(frames):
        raise ValueError('Incomplete pixel comparison')
    return hashes


def checked_render(blender, plan, dest, width, first, last, workers, reused, verify_all):
    args = (blender, plan)
    bounds = (width, first, last)
    report = dict(reused=sorted(reused), checked=[])
    try:
        count = render(*args, dest, *bounds, workers, reused)
        report['workers'] = count
        if count == 1 and not reused:
            return report
        for scene in plan['scenes']:
            if round(scene['t0']*24) < last and round(scene['t1']*24) > first:
                if not (dest / (scene['id'] + '.blend')).is_file():
                    raise ValueError('Missing Blender scene')
        if any(not (dest / f'f{i:05d}.png').is_file() for i in range(first, last)):
            raise ValueError('Missing frame')
        frames = list(range(first, last)) if verify_all else samples(plan, first, last)
        with tempfile.TemporaryDirectory(dir=dest) as temp:
            ref = Path(temp)
            render(*args, ref, *bounds, 1, checks=None if verify_all else frames)
            expected, actual = pixels(ref, frames), pixels(dest, frames)
            report['checked'] = frames
            if actual != expected:
                bad = [i for i, a, b in zip(frames, actual, expected) if a != b]
                raise ValueError(f'Pixel mismatch at {bad[:10]}')
    except (subprocess.CalledProcessError, RuntimeError, ValueError, OSError) as error:
        if str(workers) == '1' and not reused:
            raise
        print(f'Switching to serial rendering: {error}', flush=True)
        # Retain rejected results separately. No failed file can enter encoding.
        rejected = dest / 'rejected'
        rejected.mkdir()
        for path in dest.iterdir():
            if path != rejected:
                path.rename(rejected / path.name)
        render(*args, dest, *bounds, 1)
        report.update(workers=1, reused=[], fallback=str(error))
    return report
