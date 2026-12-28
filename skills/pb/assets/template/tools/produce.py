"""Render a fixed source snapshot. Compare serial frames before publishing."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import wave


def sources(root, copy_to=None):
    digest = hashlib.sha256()
    paths = [root / name for name in ('pb-spec.md', 'visual-spec.json')]
    for directory in ('src', 'public', 'audio', 'tools'):
        paths.extend(sorted((root / directory).rglob('*')))
    for path in paths:
        name = path.relative_to(root)
        if ('__pycache__' in name.parts or name == Path('audio/mix.wav')
                or not path.is_file()):
            continue
        if copy_to:
            target = copy_to / name
            target.parent.mkdir(exist_ok=True, parents=True)
            shutil.copy2(path, target)
            path = target
        digest.update(os.fsencode(name) + b'\0')
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.digest()


def render(root, frames, workers, sample=False):
    args = ['node', 'tools/render.mjs', '--dir', str(frames), '--workers', str(workers)]
    if sample:
        args.append('--sample')
    subprocess.run(args, cwd=root, check=True)


def verify(root, frames, total):
    full = os.getenv('VERIFY_ALL') == '1'
    serial = root / 'serial'
    render(root, serial, 1, sample=not full)
    references = sorted(serial.glob('f*.png'))
    if not references or (full and len(references) != total):
        raise ValueError('Incomplete serial reference')
    for reference in references:
        # Same Chromium build and PNG encoder. Byte equality implies pixel equality.
        if reference.read_bytes() != (frames / reference.name).read_bytes():
            print(f'{reference.name} differs. Using the entire serial render.', flush=True)
            if full:
                for image in references:
                    image.replace(frames / image.name)
            else:
                render(root, frames, 1)
            return
    print(f'{len(references)} serial reference frames matched', flush=True)


def produce(root, frames, out):
    stamp = sources(Path('.'), root)
    plan = json.loads((root / 'public/timeline.json').read_text())
    total = round(plan['duration'] * 24)
    workers = int(os.getenv('WORKERS', '6'))
    if workers < 1 or plan['fps'] != 24 or total < 1:
        raise ValueError('Expected positive workers and a nonempty 24 fps timeline')
    with subprocess.Popen([sys.executable, 'audio/build_audio.py'], cwd=root) as audio:
        try:
            render(root, frames, workers)
            if workers > 1:
                verify(root, frames, total)
        except BaseException:
            audio.terminate()
            raise
        if audio.wait():
            raise RuntimeError('Audio build failed')
    mix = root / 'audio/mix.wav'
    with wave.open(str(mix)) as wav:
        if (wav.getnchannels(), wav.getframerate(), wav.getnframes()) != (2, 48000, total * 2000):
            raise ValueError('Expected a full length 48 kHz stereo mix')
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        video = Path(tmp).resolve() / out.name
        subprocess.run(['bash', 'tools/encode.sh', frames, video, mix], cwd=root, check=True)
        if stamp != sources(Path('.')) or stamp != sources(root):
            raise RuntimeError('Production inputs changed. Rebuild before publishing.')
        mix.replace('audio/mix.wav')
        video.replace(out)
    print(f'wrote {out}')


if __name__ == '__main__':
    Path('frames').mkdir(exist_ok=True)
    frames = Path(tempfile.mkdtemp(prefix='run.', dir='frames')).resolve()
    print(f'Rendering to {frames}', flush=True)
    with tempfile.TemporaryDirectory(dir='frames') as tmp:
        produce(Path(tmp).resolve(), frames, Path(sys.argv[1]))
