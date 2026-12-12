---
name: pb
description: >-
  Generate a 1080p procedural "Pelican Riding a Bicycle" (鹈鹕踩车 / 醍醐踩车)
  tribute film for any theme (TV drama, Wuxia, MMO, action game, Dota 2 TI esports,
  anime, cinema). Use when invoked as "pb", "pb <topic>", or when executing an
  approved pb-spec.md.
---

# pb — Pelican Bizarre Film Builder

Build a complete 1080p / 24 fps animated MP4 (100–120 s, H.264 + 48 kHz stereo AAC) with zero external image/video assets, starring one consistent white pelican riding a vintage road bicycle left-to-right across iconic moments of any theme.

Companion planning skills (all output `pb-spec.md` consumed directly by `pb`):
- `pb-pre <topic>`: generate 15–20 candidate iconic scenes first so the user picks which ones to film.
- `pb-spec <topic>`: draft a complete reviewable script & scene prompt (`pb-spec.md`) before filming.
- `pb-ask <topic>`: co-design the film interactively over 3–4 short Q&A rounds.

## Steps

### 1. Load Plan or Research Topic Online
- If `./pb-spec.md` exists in the current workspace, read and follow it as the single source of truth.
- Otherwise, search the web for authoritative facts on `<topic>`: 8–12 iconic moments in order, verified character appearances (hair, outfit colors, weapons/items/companions), and exact opponent/bond pairings. Consult [`references/style-matrix.md`](references/style-matrix.md) to pick art direction, transitions, Pelican wardrobe, and per-scene BGM genres, and save the locked plan to `./pb-spec.md`.

**Done when**: `./pb-spec.md` has intro + 8–12 scenes (100–120 s total), verified character visual specs, and alternating left/right Pelican stop positions.

### 2. Scaffold Project from Bundled Template
Copy the zero-dependency template into the workspace:
```bash
cp -r ~/.agents/skills/pb/assets/template/. ./
chmod +x tools/encode.sh
```
Write `tools/mktimeline.mjs` from `pb-spec.md` and run `node tools/mktimeline.mjs` to produce `public/timeline.json` (24 fps, 120 BPM, `t0`/`t1`/`dur`, `act`, `title`, `en`, `accent`, `trans`, and `quiet: true` for silent/tragic scenes).

**Done when**: `public/timeline.json` exists with exact total duration 100–120 s.

### 3. Build Theme Art Library (`src/theme.js`)
Read [`references/art-and-rig-guide.md`](references/art-and-rig-guide.md) first.
- Call `V.setPelicanTheme({...})` once at the top of `src/theme.js` to lock the Pelican's theme outfit, headwear, crest, and bike paint across every scene.
- Build multi-layered parallax backdrops, canonical characters (clean luminous faces with bright dual-highlight eyes and zero dark cheek blocks; guaranteed two visible articulated arms), and rich ability/skill VFX.

**Done when**: Every backdrop, character, companion/ability, and prop in `pb-spec.md` is implemented in `src/theme.js`.

### 4. Implement Scenes & Visually Inspect Contact Sheets
Write `src/scenes/intro.js` and `src/scenes/<id>.js` as deterministic pure functions `draw(t, u, meta)`:
- Drive Pelican motion with `V.G.journey(t, u, meta.dur, stopX, opts)` (rides in left → stops/participates → rides off right), alternating stop side and `flip` between adjacent scenes.
- Use `V.G.track(u, keys)` for smooth quintic motion curves and pick vivid Pelican expressions (`confident`, `smug`, `shock`, `fierce`, `sad`, `dizzy`, `hype`, `serene`).
- After every 3–4 scenes, render and visually inspect contact sheets and 1080p close-ups:
  ```bash
  node tools/sheet.mjs out/sheet_1.png <t1> <t2> ...
  node tools/shot.mjs "index.html?notrans=1" out/check.png <t_hero>
  ```
  Verify on every rendered image: feet sit flush on pedals, wings grip handlebars/bell, faces look clean and lively, both arms are visible on every character, canonical details match research, and zero console/page errors appear. Fix any issue before proceeding.

**Done when**: All scenes and transitions pass visual inspection with zero errors.

### 5. Compose Per-Scene BGM & SFX (`audio/build_audio.py`)
Write `audio/build_audio.py` importing `AudioEngine` from `audio/audio_kit.py`:
- Assign every scene a distinct BGM arrangement (genre, key, lead instrument, rhythm) plus frame-synced SFX (bicycle bell, impacts, ambience, dramatic silence drops).
- Run `python3 audio/build_audio.py` to export `audio/mix.wav` (48 kHz stereo).

**Done when**: `audio/mix.wav` matches the exact duration in `public/timeline.json`.

### 6. Render Full 1080p Video & Encode MP4
```bash
rm -rf frames && mkdir -p frames
node tools/render.mjs --from 0 --to <TOTAL_FRAMES-1> --workers 6 --dir frames
TITLE="<Film Title>" tools/encode.sh frames out/<slug>.mp4 audio/mix.wav
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate,channels -of default=noprint_wrappers=1 out/<slug>.mp4
```

**Done when**: `render.mjs` finishes with `failed: none; scene errors: 0; filled: 0` and `ffprobe` confirms `1920x1080`, `24/1` fps, `h264` + `aac` `48000` Hz stereo.
