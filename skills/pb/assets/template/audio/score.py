"""Original scene cues. Run python3 audio/score.py or add Foley to compose(timeline)."""
import json
import math
from pathlib import Path
from typing import NamedTuple

from audio_kit import AudioEngine


class Cue(NamedTuple):
    tonic: int
    lead: str
    pluck: str
    pad: str
    roots: tuple
    # Eighth-note positions for melody and kick.
    melody: tuple
    kicks: tuple
    gain: float


CUES = {
    "dawn": Cue(60, "dizi", "harp", "strings", (0, 5, 3, 4), (0, 3, 4, 6), (), .82),
    "mystery": Cue(57, "glock", "pipa", "organ", (0, 1, 5, 4), (1, 2, 5, 7), (0,), .72),
    "chase": Cue(62, "guzheng", "slap", "strings", (0, 5, 2, 6), (0, 1, 3, 4, 6, 7), (0, 3, 4, 6), 1),
    "lament": Cue(57, "erhu", "piano", "cello", (5, 3, 0, 4), (0, 5), (), .66),
    "triumph": Cue(65, "brass", "mandolin", "strings", (0, 3, 5, 4), (0, 2, 3, 5, 6), (0, 4), 1),
}
MAJOR = (0, 2, 4, 5, 7, 9, 11)
MINOR = (0, 2, 3, 5, 7, 8, 10)


def arrange(engine, start, end, step, name, index):
    cue = CUES[name]
    scale = MINOR if name in ("mystery", "chase", "lament") else MAJOR

    def pitch(degree):
        octave, pos = divmod(degree, 7)
        return cue.tonic + 12 * octave + scale[pos]

    bars = math.ceil((end - start) / (8 * step))
    for bar in range(bars):
        t = start + bar * 8 * step
        length = min(end - t, 8 * step)
        resolve = bars > 1 and bar == bars - 1 and name in ("lament", "triumph")
        root = 0 if resolve else cue.roots[bar % 4]
        gain = cue.gain * (.9 + .1 * (bar % 2))
        notes = [pitch(root + d) - 12 for d in (0, 2, 4)]
        engine.chord(t, length, notes, .16 * gain, cue.pad, min(.1, length / 5))

        # Answer the rising phrase with a descending variation every other bar.
        phrase = (0, 4, 2, 7, 4, 3) if (bar + index) % 2 == 0 else (4, 2, 0, 1, 2, 4)
        melody = (0,) if resolve else cue.melody
        for j, pos in enumerate(melody):
            at = t + pos * step
            if at >= end:
                break
            next_pos = melody[j + 1] if j + 1 < len(melody) else 8
            dur = min(end - at, step * (next_pos - pos) * .94)
            degree = 7 if resolve else root + phrase[j]
            engine.tone(at, dur, engine.midi_hz(pitch(degree)), gain * (.17 if j == 0 else .135),
                        .12, cue.lead, min(.015, dur / 5), .78, vib=.0025)

        for pos in range(8):
            at = t + pos * step
            if at >= end or (resolve and pos > 0):
                break
            if pos == 0 or (pos == 4 and cue.kicks):
                bass = pitch(root) - 24 + (7 if pos else 0)
                engine.tone(at, min(end - at, step * 3.8), engine.midi_hz(bass),
                            .19 * gain, inst="sine", decay=.68)
            if pos in cue.kicks and end - at >= .19:
                engine.kick(at, .25 * gain)
            if cue.kicks and pos % 2:
                engine.noise(at, min(.09, end - at), .063 * gain, .36,
                             seed=index * 1000 + bar * 8 + pos, lp_alpha=.85)
            if name in ("chase", "triumph") and pos in (2, 6):
                engine.noise(at, min(.22, end - at), .19 * gain, -.14)
            if pos % 2 or name == "chase":
                note = notes[(pos // 2 + bar) % 3] + 12
                engine.tone(at, min(step * 1.5, end - at), engine.midi_hz(note),
                            .085 * gain, -.4, cue.pluck)

    engine.end_reverb(start, end)


def select_cues(scenes):
    previous = None
    for i, scene in enumerate(scenes):
        name = scene.get("music")
        if scene.get("quiet") or name == "silent":
            previous = None
        elif name is None:
            choices = [key for key in CUES if key != previous]
            if i == len(scenes) - 1:
                previous = "triumph" if "triumph" in choices else "dawn"
            else:
                following = scenes[i + 1].get("music", "triumph")
                options = [key for key in choices if key != following]
                previous = options[i % len(options)]
        elif name not in CUES:
            raise ValueError(f"Unknown music cue {name!r} for {scene['id']}")
        elif name == previous:
            raise ValueError(f"Choose a different cue for {scene['id']} after {name}")
        else:
            previous = name
        yield previous


def compose(timeline):
    scenes = timeline["scenes"]
    duration = timeline.get("duration", scenes[-1]["t1"])
    bpm = timeline.get("bpm", 120)
    if not math.isfinite(bpm) or bpm <= 0:
        raise ValueError("Expected positive bpm")
    step = 30 / bpm
    engine = AudioEngine(duration)
    previous = 0
    for i, (scene, name) in enumerate(zip(scenes, select_cues(scenes))):
        start, end = scene["t0"], scene["t1"]
        if not previous <= start < end <= duration:
            raise ValueError(f"Invalid scene bounds for {scene['id']}")
        previous = end
        if name:
            arrange(engine, start, end, step, name, i)
    return engine


if __name__ == "__main__":
    folder = Path(__file__).resolve().parent
    timeline = json.loads((folder.parent / "public/timeline.json").read_text(encoding="utf-8"))
    compose(timeline).export_wav(str(folder / "mix.wav"))
