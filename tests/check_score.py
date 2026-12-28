import sys
import tempfile
import wave
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "skills/pb/assets/template/audio"))
from score import CUES, compose, select_cues

for count in range(2, 21):
    cues = list(select_cues([{}] * count))
    assert cues[-1] == "triumph"
    assert all(a != b for a, b in zip(cues, cues[1:]))

scenes = [dict(id=name, t0=i, t1=i + 1, music=name)
          for i, name in enumerate([*CUES, "silent"])]
with tempfile.TemporaryDirectory() as folder:
    path = str(Path(folder) / "test.wav")
    compose({"scenes": scenes}).export_wav(path)
    with wave.open(path) as audio:
        assert audio.getframerate() == 48000 and audio.getnchannels() == 2
        assert audio.getnframes() == 288000
        for cue in CUES:
            assert any(audio.readframes(48000)), cue
        assert not any(audio.readframes(48000))
