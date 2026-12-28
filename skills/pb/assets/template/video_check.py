"""Decode the finished MP4 locally. Report candidate issues without exporting images."""
import json
from pathlib import Path
import re
import subprocess
import sys


def check_video(video):
    video = Path(video).resolve()
    result = subprocess.run([
        'ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-xerror', '-i', str(video),
        '-map', '0:v:0', '-map', '0:a:0',
        '-vf', 'blackdetect=d=0.25:pic_th=0.98,freezedetect=n=-55dB:d=0.75',
        '-af', 'silencedetect=n=-50dB:d=1', '-f', 'null', '-',
    ], stderr=subprocess.PIPE, text=True)
    if result.returncode:
        raise RuntimeError(f'Video decode failed for {video.name}\n{result.stderr[-1500:]}')
    events = []
    for kind, edge, seconds in re.findall(
            r'(black|freeze|silence)_(start|end):\s*([0-9.eE+-]+)', result.stderr):
        events.append(dict(kind=kind, edge=edge, seconds=float(seconds)))
    events.sort(key=lambda e: e['seconds'])
    report = video.with_suffix('.review.json')
    report.write_text(json.dumps(dict(video=video.name, events=events), indent=2))
    print(f'{video.name} decoded. Review {sum(e["edge"] == "start" for e in events)} '
          f'candidate intervals in {report}')
    return events


if __name__ == '__main__':
    check_video(sys.argv[1])
