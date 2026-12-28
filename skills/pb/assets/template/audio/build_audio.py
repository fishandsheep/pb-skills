"""Project score and frame-aligned Foley. Add custom cues before export."""
import json
from pathlib import Path
from score import compose

plan = json.loads(Path('public/timeline.json').read_text())
engine = compose(plan)
sounds = {'bell': engine.bell, 'kick': engine.kick, 'slash': engine.sword_slash}
for scene in plan['scenes']:
    for cue in scene.get('foley', []):
        sounds[cue['kind']](scene['t0'] + cue['at'], **cue.get('options', {}))
engine.export_wav('audio/mix.wav')
