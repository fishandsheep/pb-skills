"""Create a self-contained Blender production in an unused directory."""
from pathlib import Path
import shutil
import sys

assets = Path(__file__).resolve().parent
target = Path(sys.argv[1])
target.mkdir(parents=True, exist_ok=False)
for source in (assets / 'blender').glob('*.py'):
    shutil.copy2(source, target / source.name)
shutil.copy2(assets / 'template/video_check.py', target)
shutil.copy2(assets / 'template/pb.py', target)
(target / 'public').mkdir()
shutil.copy2(assets / 'blender/timeline.json', target / 'public/timeline.json')
shutil.copytree(assets / 'template/audio', target / 'audio',
                ignore=shutil.ignore_patterns('*.wav','__pycache__'))
print(target.resolve())
