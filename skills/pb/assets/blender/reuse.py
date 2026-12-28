"""Verified, whole-scene reuse within one scaffolded 1080p production."""
import hashlib
import json
import os
from pathlib import Path
import tempfile


def _digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def _file_hash(path, output=None):
    digest = hashlib.sha256()
    with path.open('rb') as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b''):
            digest.update(chunk)
            if output is not None:
                output.write(chunk)
    return digest.hexdigest()


def _raise(error):
    raise error


def source_digest(*, visual=False):
    """Hash file names and content, including nested modules and local art assets."""
    files = {}
    for root, dirs, names in os.walk('.', onerror=_raise):
        folder = Path(root)
        dirs[:] = [d for d in dirs if d not in {'.git', '__pycache__', '.pytest_cache'}]
        if folder == Path('.'):
            dirs[:] = [d for d in dirs if d != 'out' and not (visual and d == 'audio')]
        for directory in dirs:
            if (folder / directory).is_symlink():
                raise ValueError(f'Cannot fingerprint linked directory {folder / directory}')
        for name in names:
            path = folder / name
            if path == Path('audio/mix.wav') or (visual and path == Path('public/timeline.json')):
                continue
            files[str(path)] = _file_hash(path)
    return _digest(files)


def _scenes(plan, renderer):
    # Cross-scene timing and global look are shared. Other scene metadata stays local.
    timeline = {k: v for k, v in plan.items() if k != 'scenes'}
    timeline['scenes'] = [[s['id'], s['t0'], s['t1']] for s in plan['scenes']]
    shared = _digest([renderer, source_digest(visual=True), timeline])
    for scene in plan['scenes']:
        name = scene['id']
        key = _digest([shared, {k: v for k, v in scene.items() if k != 'music'}])
        start, end = (round(scene[t] * plan['fps']) for t in ('t0', 't1'))
        yield name, key, [name + '.blend'] + [f'f{i:05d}.png' for i in range(start, end)]


def record(dest, plan, renderer, *, source=None):
    """Publish only after all final checks pass. Preview builds never call this."""
    manifest = {}
    for name, key, files in _scenes(plan, renderer):
        manifest[name] = dict(key=key, hashes={f: _file_hash(dest / f) for f in files})
    temporary = dest / 'reuse.json.part'
    temporary.write_text(json.dumps(manifest))
    if source is not None and source_digest() != source:
        raise ValueError('Production inputs changed before cache publication')
    temporary.replace(dest / 'reuse.json')


def restore(previous, dest, plan, renderer):
    """Recover complete scenes into a fresh directory. Never trust paths from the manifest."""
    try:
        manifest = json.loads((previous / 'reuse.json').read_text())
    except (OSError, ValueError):
        return set()
    if not isinstance(manifest, dict):
        return set()
    reused = set()
    for name, key, files in _scenes(plan, renderer):
        entry = manifest.get(name)
        if not isinstance(entry, dict) or entry.get('key') != key:
            continue
        hashes = entry.get('hashes')
        if not isinstance(hashes, dict) or hashes.keys() != set(files):
            continue
        # Stage independent copies so a damaged scene leaves no partial files and a
        # later fallback render can never overwrite the previous production.
        with tempfile.TemporaryDirectory(dir=dest) as tmp:
            staging = Path(tmp)
            for f in files:
                source = previous / f
                if source.is_symlink() or not source.is_file():
                    break
                with (staging / f).open('wb') as output:
                    if _file_hash(source, output) != hashes[f]:
                        break
            else:
                for f in files:
                    (staging / f).replace(dest / f)
                reused.add(name)
    return reused
