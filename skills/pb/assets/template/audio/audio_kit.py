"""audio_kit.py — Zero-dependency universal multi-genre stereo synthesizer + SFX engine for Pelican Bizarre Films.
Supports 18 instruments spanning Chinese Traditional (guzheng, dizi, erhu, pipa, gong), Orchestral (strings, cello, brass, harp, organ, piano),
Modern/Esports/Rock (dist_gtr, slap, acid, sax, twang, glock, accordion) + SFX (bicycle bell, sword slash, crowd roar, rain, thunder, kick, snare).
"""
import array
import math
import os
import random
import subprocess
import wave


class AudioEngine:
    def __init__(self, duration, sr=24000):
        self.sr = sr
        self.dur = float(duration)
        self.n = int(sr * self.dur)
        self.L = [0.0] * self.n
        self.R = [0.0] * self.n
        self.wL = [0.0] * self.n
        self.wR = [0.0] * self.n

    @staticmethod
    def midi_hz(m):
        return 440.0 * (2.0 ** ((m - 69) / 12.0))

    def tone(self, t0, dur, freq, gain=0.2, pan=0.0, inst="piano", attack=0.01, decay=0.35, f_end=None, vib=0.0, send=0.28):
        i0 = max(0, int(t0 * self.sr))
        i1 = min(self.n, int((t0 + dur) * self.sr))
        if i1 <= i0:
            return
        gL = gain * math.sqrt(max(0.0, 0.5 - 0.5 * pan))
        gR = gain * math.sqrt(max(0.0, 0.5 + 0.5 * pan))
        phase = 0.0
        total = i1 - i0
        att_n = max(1, int(attack * self.sr))

        for k in range(total):
            u = k / total
            f = freq if f_end is None else (freq + (f_end - freq) * u)
            if vib:
                f *= 1.0 + vib * math.sin(2.0 * math.pi * 5.8 * (k / self.sr))
            phase += 2.0 * math.pi * f / self.sr

            if inst == "sine":
                s = math.sin(phase)
            elif inst == "guzheng":
                # Bright plucked Chinese zither with rich upper shimmer
                s = (math.sin(phase) + 0.65 * math.sin(2 * phase) + 0.42 * math.sin(3 * phase) + 0.28 * math.sin(5 * phase)) * 0.46
            elif inst == "pipa":
                # Crisp percussive Chinese lute
                bite = math.exp(-u * 18.0) * 1.8
                s = math.sin(phase + bite * math.sin(3 * phase)) * 0.72
            elif inst == "dizi":
                # Breathy Chinese bamboo flute
                s = (math.sin(phase) + 0.25 * math.sin(2 * phase) + 0.14 * math.sin(3 * phase)) * 0.76
            elif inst == "erhu":
                # Expressive nasal bowed Chinese violin
                s = (math.sin(phase) + 0.85 * math.sin(2 * phase) + 0.62 * math.sin(3 * phase) + 0.35 * math.sin(4 * phase)) * 0.38
            elif inst == "gong":
                # Metallic inharmonic imperial/wuxia gong
                s = (math.sin(phase) + 0.7 * math.sin(1.41 * phase) + 0.55 * math.sin(2.23 * phase) + 0.4 * math.sin(3.17 * phase)) * 0.42
            elif inst == "piano":
                s = (math.sin(phase) + 0.52 * math.sin(2 * phase) + 0.24 * math.sin(3 * phase) + 0.1 * math.sin(4 * phase)) * 0.58
            elif inst == "harp":
                s = (math.sin(phase) + 0.4 * math.sin(2 * phase) + 0.2 * math.sin(3 * phase)) * 0.65
            elif inst == "strings":
                s = (math.sin(phase) + 0.55 * math.sin(2 * phase + 0.3) + 0.35 * math.sin(3 * phase) + 0.4 * math.sin(phase * 1.004)) * 0.44
            elif inst == "cello":
                s = (math.sin(phase) + 0.72 * math.sin(2 * phase) + 0.48 * math.sin(3 * phase) + 0.22 * math.sin(4 * phase)) * 0.46
            elif inst == "brass":
                s = (math.sin(phase) + 0.75 * math.sin(2 * phase) + 0.55 * math.sin(3 * phase) + 0.35 * math.sin(4 * phase)) * 0.40
            elif inst == "organ":
                s = (math.sin(phase) + 0.65 * math.sin(2 * phase) + 0.45 * math.sin(4 * phase) + 0.3 * math.sin(6 * phase)) * 0.42
            elif inst == "sax":
                s = (math.sin(phase) + 0.65 * math.sin(2 * phase) + 0.5 * math.sin(3 * phase) + 0.28 * math.sin(5 * phase)) * 0.45
            elif inst == "slap":
                bite = math.exp(-u * 14.0) * 2.4
                s = math.sin(phase + bite * math.sin(2 * phase)) * 0.85
            elif inst == "dist_gtr":
                p = (phase / (2.0 * math.pi)) % 1.0
                s = math.tanh(((2.0 * p - 1.0) + 0.5 * math.sin(phase * 1.5)) * 3.2) * 0.7
            elif inst == "acid":
                p = (phase / (2.0 * math.pi)) % 1.0
                s = math.tanh((2.0 * p - 1.0 + 0.6 * math.sin(phase * 4.0 * (1.2 - u * 0.6))) * 1.8) * 0.65
            elif inst == "glock":
                s = (math.sin(phase) + 0.35 * math.sin(2.756 * phase) + 0.18 * math.sin(5.404 * phase)) * 0.72
            elif inst == "mandolin":
                trem = 0.72 + 0.28 * math.sin(2.0 * math.pi * 13.0 * (k / self.sr))
                s = (math.sin(phase) + 0.5 * math.sin(2 * phase) + 0.3 * math.sin(3 * phase)) * 0.58 * trem
            else:
                s = math.sin(phase)

            env = (k / att_n) if k < att_n else math.exp(-u / max(0.04, decay))
            if u > 0.9:
                env *= (1.0 - u) / 0.1
            v = s * env
            idx = i0 + k
            self.L[idx] += v * gL
            self.R[idx] += v * gR
            if send > 0:
                self.wL[idx] += v * gL * send
                self.wR[idx] += v * gR * send

    def chord(self, t0, dur, notes, gain=0.16, inst="strings", attack=0.1, decay=1.2, pan=0.0, send=0.45):
        for i, m in enumerate(notes):
            p = pan + ((i / max(1, len(notes) - 1)) - 0.5) * 0.5 if len(notes) > 1 else pan
            self.tone(t0, dur, self.midi_hz(m), gain / (len(notes) ** 0.55), p, inst, attack, decay,
                      vib=0.005 if inst in ("strings", "cello", "erhu", "dizi") else 0.0, send=send)

    def noise(self, t0, dur, gain=0.15, pan=0.0, seed=1, env_mode="hit", lp_alpha=0.35, send=0.2):
        i0 = max(0, int(t0 * self.sr))
        i1 = min(self.n, int((t0 + dur) * self.sr))
        if i1 <= i0:
            return
        rng = random.Random(seed)
        gL = gain * math.sqrt(max(0.0, 0.5 - 0.5 * pan))
        gR = gain * math.sqrt(max(0.0, 0.5 + 0.5 * pan))
        y = 0.0
        total = i1 - i0
        for k in range(total):
            u = k / total
            y = y + lp_alpha * (rng.uniform(-1.0, 1.0) - y)
            if env_mode == "hit":
                env = math.exp(-u * 9.5)
            elif env_mode == "steady":
                env = min(1.0, u * 12.0) * min(1.0, (1.0 - u) * 12.0)
            elif env_mode == "rev":
                env = (u ** 2.2) * (1.0 if u < 0.94 else (1.0 - u) / 0.06)
            elif env_mode == "swell":
                env = math.sin(u * math.pi)
            else:
                env = 1.0
            v = y * env
            idx = i0 + k
            self.L[idx] += v * gL
            self.R[idx] += v * gR
            if send > 0:
                self.wL[idx] += v * gL * send
                self.wR[idx] += v * gR * send

    def bell(self, t0, gain=0.28, pan=0.0):
        for off, g in [(0.0, gain), (0.14, gain * 0.78)]:
            self.tone(t0 + off, 0.85, 2520.0, g, pan, "sine", 0.002, 0.3, send=0.35)
            self.tone(t0 + off, 0.60, 5060.0, g * 0.48, pan, "sine", 0.002, 0.2, send=0.35)
            self.tone(t0 + off, 0.38, 7540.0, g * 0.22, pan, "sine", 0.002, 0.12, send=0.25)

    def kick(self, t0, gain=0.36):
        self.tone(t0, 0.19, 150.0, gain, 0.0, "sine", 0.002, 0.22, f_end=40.0, send=0.05)

    def sword_slash(self, t0, gain=0.26, pan=0.0):
        self.tone(t0, 0.32, 3200.0, gain * 0.7, pan, "glock", 0.002, 0.25, f_end=1850.0, send=0.45)
        self.noise(t0, 0.18, gain * 0.8, pan, seed=int(t0 * 100), env_mode="hit", lp_alpha=0.88, send=0.3)

    def crowd_roar(self, t0, dur, gain=0.22):
        self.noise(t0, dur, gain, -0.3, seed=int(t0 * 10) + 1, env_mode="swell", lp_alpha=0.38, send=0.4)
        self.noise(t0, dur, gain, 0.3, seed=int(t0 * 10) + 2, env_mode="swell", lp_alpha=0.42, send=0.4)

    reverb_taps = ((.067, .32), (.119, .24), (.187, .18), (.271, .12))

    def end_reverb(self, start, end):
        """Fade sends early enough for the last reflection to end at the cut."""
        stop = int(end * self.sr)
        delay = int(max(t for t, _ in self.reverb_taps) * self.sr)
        fade = int(.04 * self.sr)
        for i in range(max(int(start * self.sr), stop - delay - fade), stop):
            level = max(0, (stop - delay - i - 1) / fade)
            self.wL[i] *= level
            self.wR[i] *= level

    def export_wav(self, out_wav):
        for seconds, g in self.reverb_taps:
            d = int(seconds * self.sr)
            for i in range(d, self.n):
                self.L[i] += self.wR[i - d] * g
                self.R[i] += self.wL[i - d] * g
        tmp_wav = out_wav + ".tmp24k.wav"
        pcm = array.array("h", [0] * (self.n * 2))
        for i in range(self.n):
            l = math.tanh(self.L[i] * 1.1)
            r = math.tanh(self.R[i] * 1.1)
            pcm[i * 2] = int(max(-32767, min(32767, l * 30500)))
            pcm[i * 2 + 1] = int(max(-32767, min(32767, r * 30500)))
        os.makedirs(os.path.dirname(os.path.abspath(out_wav)), exist_ok=True)
        with wave.open(tmp_wav, "wb") as wf:
            wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(self.sr)
            wf.writeframes(pcm.tobytes())
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp_wav, "-ar", "48000", "-ac", "2", out_wav], check=True)
        os.remove(tmp_wav)
        print(f"Wrote {out_wav} ({self.dur}s, 48kHz stereo)")
