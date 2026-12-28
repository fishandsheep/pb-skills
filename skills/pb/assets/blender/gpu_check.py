"""NVIDIA discovery and per-scene Blender graphics context checks."""
import csv
import json
import os
from pathlib import Path
import re
import subprocess


def smi(*args):
    return subprocess.check_output(['nvidia-smi', *args], text=True, timeout=10,
                                   stderr=subprocess.STDOUT)


def detect(mode='auto'):
    if mode == 'off':
        return []
    try:
        rows = smi('--query-gpu=index,uuid,name,driver_version,memory.total,memory.free',
                   '--format=csv,noheader,nounits')
        cards = [dict(index=int(i), uuid=uid, name=name, driver=driver,
                      total_mib=int(total), free_mib=int(free))
                 for i, uid, name, driver, total, free in csv.reader(rows.splitlines(), skipinitialspace=True)]
        if cards:
            return cards
    except (OSError, subprocess.SubprocessError, ValueError):
        pass
    if mode == 'required' or Path('/proc/driver/nvidia/gpus').exists() or Path('/dev/nvidiactl').exists():
        raise SystemExit('NVIDIA unavailable. Check device access and driver. In a sandbox request '
                         'GPU access for this production. Use --gpu off only for an unverified backend.')
    return []


def identity(cards, mode):
    # Free memory varies continuously and must never enter a source fingerprint.
    return json.dumps([mode, [{k: v for k, v in card.items() if k != 'free_mib'}
                              for card in cards]], sort_keys=True)


def capacity(cards, preview_mib=0):
    # Leave at least 1 GiB or 15% for the desktop. Preview is half resolution.
    budget = min(c['free_mib'] - max(1024, c['total_mib'] * .15) for c in cards)
    per_worker = max(3072, preview_mib * 4)
    return max(1, int(budget // per_worker))


def graphics_memory(table, pid):
    pattern = rf'^\s*\|\s*(\d+)\s+\S+\s+\S+\s+{pid}\s+(?:C\+)?G\s+.*?\s+(\d+)\s*MiB\s*\|'
    match = re.search(pattern, table, re.MULTILINE)
    if match:
        return int(match[1]), int(match[2])


def monitor(folder, scene_id):
    """Called by Blender on render_write. Exceptions in handlers alone don't stop Blender."""
    path = folder / (scene_id + '.gpu.json')
    pid = os.getpid()
    peak = 0
    calls = 0

    def sample(scene, *_):
        nonlocal peak, calls
        calls += 1
        if calls > 1 and calls % 24:
            return
        usage = graphics_memory(smi(), pid)
        if usage:
            index, used = usage
            if not path.exists() or used > peak:
                peak = used
                path.write_text(json.dumps(dict(index=index, pid=pid, sampled_mib=peak)))

    return sample


if __name__ == '__main__':
    print(json.dumps(detect(), indent=2))
