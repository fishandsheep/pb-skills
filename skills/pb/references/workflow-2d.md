# 2D workflow

### 1. Load Plan or Research Topic Online
- If `./pb-spec.md` exists in the current workspace, read and follow it as the single source of truth.
- Otherwise, reuse verified facts from this project and search the web only to resolve missing or conflicting details about `<topic>`: 8–12 iconic moments in order, verified character appearances (hair, outfit colors, weapons/items/companions), and exact opponent/bond pairings. Read only matching rows and pacing in [`references/style-matrix.md`](style-matrix.md) to pick art direction, transitions, Pelican wardrobe, and per-scene BGM genres, and save the locked plan to `./pb-spec.md`.

**Done when**: `./pb-spec.md` has intro + 8–12 scenes (100–120 s total), verified character visual specs, and alternating left/right Pelican stop positions.

### 2. Scaffold Project from Bundled Template
Copy the zero-dependency template into the workspace:
```bash
cp -r ~/.agents/skills/pb/assets/template/. ./
mkdir -p src/scenes
chmod +x tools/encode.sh
```
Compile the [production data](project.md) with pb.py. Include act, title, en, accent, trans, music and quiet as needed. Lock the visual settings and dispatch steps 3–5 together. Use the [2D API](api-2d.md) for drawing and [audio API](api-audio.md) for sound.

**Done when**: `public/timeline.json` exists with exact total duration 100–120 s.

### 3. 2D only — Build Theme Art Library (`src/theme.js`)
Read [`references/art-and-rig-guide.md`](art-and-rig-guide.md) first.
- Call `V.setPelicanTheme({...})` once at the top of `src/theme.js` to lock the Pelican's theme outfit, headwear, crest, and bike paint across every scene.
- For tracking shots, `V.landscape(ctx, distance, mood)` provides scrolling ridges and road in `sunrise`, `alpine` or `dusk`. Use travel in pixels, add location-specific landmarks and foreground occlusion, and vary camera distance and weather between shots.
- Build multi-layered parallax backdrops, canonical characters (clean luminous faces with bright dual-highlight eyes and zero dark cheek blocks; guaranteed two visible articulated arms), and rich ability/skill VFX.

**Done when**: Every backdrop, character, companion/ability, and prop in `pb-spec.md` is available through the shared theme and landscape helpers.

### 4. 2D only — Implement scenes
Use only timeline time and explicitly seeded randomness (e.g. `V.rng` with a fixed scene seed). Never depend on draw order, mutable state from earlier frames, wall time, `frameCount` or `Math.random()`. Workers may render any frame first.

Prefer [recipe scenes](api-2d.md) for shared motion. Add custom hooks for distinctive acting, sets and effects. For fully bespoke scenes register pure `draw(t,u,meta)` in `src/scenes/<id>.js` including intro. The wrapper handles journey and rider defaults. For custom draws:
- Drive Pelican motion with `V.G.journey(t, u, meta.dur, stopX, opts)` (rides in left → stops/participates → rides off right), alternating stop side and `flip` between adjacent scenes.
- Use `V.G.track(u, keys)` for smooth quintic motion curves and pick vivid Pelican expressions (`confident`, `smug`, `shock`, `fierce`, `sad`, `dizzy`, `hype`, `serene`).
- Pass journey `x`, `wheelRot`, `crank` and `effort: V.clamp(Math.abs(j.speed))` to `V.drawPelican` where `j` is the journey result. Animate the gaze (-1..1) before a nod (radians), then release and regrip with `wave: V.G.track(u, [[1,0],[1.45,1],[2,1],[2.5,0]])` in ride pose. Vary the timing by action. Give supporting characters a preparation, weight shift, contact and delayed recovery with separate joint tracks.
- Extend motion through both sides of each cut (±0.30 s). Review timing and contacts on the encoded video in step 6. Skip routine contact sheets and per-scene screenshots.

### 5. Compose Per-Scene BGM & SFX (`audio/build_audio.py`)
Use the cues assigned by the lead in step 2. Adjacent scenes should differ. Choose `music` from `dawn`, `mystery`, `chase`, `lament`, `triumph` or `silent`. `quiet: true` mutes the score. Preview with `python3 audio/score.py`. Extend the bundled Foley loop as needed. For a custom `audio/build_audio.py`, use `from score import compose`, call `engine = compose(timeline)` with the parsed timeline, add synchronized effects and call `engine.export_wav("audio/mix.wav")`.
- Assign every scene a distinct BGM arrangement (genre, key, lead instrument, rhythm) plus frame-synced SFX (bicycle bell, impacts, ambience, dramatic silence drops).
- Finish the script here. Step 6 runs it alongside frame rendering and checks the WAV duration before encoding.

### 6. Render Full 1080p Video & Encode MP4
Keep SwiftShader for 2D by default. For explicitly requested hardware WebGL set `PB_WEBGL=hardware` for all Chromium commands including serial checks. Verify the logged renderer. If the sandbox blocks GPU devices, request scoped host approval to run the specific production command with GPU access. Never mix backends when resuming or assume hardware and software pixels match.

Each run creates a fresh directory under `frames/`. Set `WORKERS` to adjust Chromium concurrency (default 6). Set `VERIFY_ALL=1` for a full comparison against serial rendering. Report the actual verification scope. The producer snapshots the inputs and compares parallel PNGs with serial samples. Use `VERIFY_ALL=1` for a full comparison on request or when frame history may affect the look. A mismatch selects the complete serial render. Stop on any production failure.
```bash
mkdir -p out
python3 pb.py check &&
  TITLE="<Film Title>" bash tools/produce.sh out/film.mp4 >out/render.log 2>&1 &&
  python3 pb.py summary out/render.log &&
  python3 pb.py check out/film.mp4
```

Follow [video review](video-review.md) on the MP4 and resolve unintended anomalies.

**Done when**: `render.mjs` finishes with `failed: none; scene errors: 0; filled: 0` and `ffprobe` confirms `1920x1080`, `24/1` fps, `h264` + `aac` `48000` Hz stereo.
