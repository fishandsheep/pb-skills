#!/bin/bash
set -eu
project=$(mktemp -d)
trap 'rm -rf "$project"' EXIT
cp -r skills/pb/assets/template/. "$project"
cd "$project"
mkdir -p src/scenes out
cat > public/timeline.json <<'JSON'
{"fps":24,"duration":1,"scenes":[
  {"id":"a","t0":0,"t1":0.5,"dur":0.5,"hud":false,"trans":"fade"},
  {"id":"b","t0":0.5,"t1":1,"dur":0.5,"hud":false}
]}
JSON
for id in a b; do
  cat > "src/scenes/$id.js" <<JS
V.scenes.$id = { draw(t, u) {
  V.bg('$id' === 'a' ? '#aabbcc' : '#223344');
  V.with2d(ctx => ctx.fillRect(800 + 400*u, 300, 100 + random(50), 200));
  V.ink("M 200 500 L 750 600", {w: 8, seed: 7, boil: true});
}};
JS
done
cat > audio/build_audio.py <<'PY'
import wave
with wave.open('audio/mix.wav', 'wb') as mix:
    mix.setparams((2, 2, 48000, 48000, 'NONE', ''))
    mix.writeframes(bytes(48000 * 4))
PY
node tools/shot.mjs "index.html?notrans=1" out/check.png 0.25
for workers in 1 3; do
  WORKERS=$workers bash tools/produce.sh "out/$workers.mp4"
  ffmpeg -v error -i "out/$workers.mp4" -map 0:v -f framemd5 "out/$workers.md5"
done
test "$(grep -c "^0," out/1.md5)" = 24
diff -r frames/run.*
diff out/{1,3}.md5
# Inject a mismatched frame and ensure the complete serial result wins.
python3 - <<'PY'
from pathlib import Path
from unittest.mock import patch
from tools import produce

snapshot = Path('scratch')
stamp = produce.sources(Path('.'), snapshot)
assert produce.sources(snapshot) == stamp
Path('src/scenes/a.js').write_text('changed')
assert produce.sources(Path('.')) != stamp
assert produce.sources(snapshot) == stamp

def render(root, folder, workers, sample=False):
    assert workers == 1
    folder.mkdir(exist_ok=True)
    for frame in range(1 if sample else 2):
        (folder / f'f{frame:05d}.png').write_bytes(b'serial')

with patch.object(produce, 'render', render):
    for mode in ('0', '1'):
        frames = Path('frames') / mode
        frames.mkdir()
        for frame in range(2):
            (frames / f'f{frame:05d}.png').write_bytes(b'parallel')
        with patch.dict('os.environ', VERIFY_ALL=mode):
            produce.verify(snapshot, frames, 2)
        assert all(image.read_bytes() == b'serial' for image in frames.glob('*.png'))
PY
