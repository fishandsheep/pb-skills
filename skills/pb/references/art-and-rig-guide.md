# Visual Craft, Rigging & Quality Standards

Hard-won rules from production runs. Apply all of these when authoring `src/theme.js` and `src/scenes/*.js`.

## 1. Clean, Lively Character Faces (Zero Muddy Cheek Blocks)
- Paint faces with a **bright, luminous skin gradient** (`#ffe6d2` → `#f7cdb0`) and at most a subtle warm peach cheek tint (`rgba(255,140,140,0.16)`).
- Keep the eye sockets and cheekbones clean and free of dark gray/black shadow blobs or dense black cross-hatch marks — at 1080p full-body scale, dark cheek polygons and purple eye-socket shading read as dirty smudges or sleepy/vacant eyes.
- Make eyes crisp and vibrant: bright white sclera, saturated radial-gradient iris (`r ≈ 4.5 px` at 1x scale), **two crisp white specular catchlights**, sharp clean upper lash line, and expressive angled eyebrows.
- Draw back hair (braids, long flowing locks, capes) **before** the neck/face, and front bangs/headgear **after** the face so hair never cuts across the jaw.

## 2. Guaranteed Dual Visible Arms & Proportion Fidelity
- Give humanoid characters slender, stylized proportions with clear shoulder-elbow-wrist articulation and fanned hand silhouettes (not round circles).
- Anchor left and right arms cleanly to opposite shoulder sides (`side = -1` extends leftward around `0.78*PI - armL`, `side = +1` extends rightward around `0.22*PI + armR`) so arms never collapse behind the torso or make a character appear one-armed.
- Respect canonical physical silhouettes discovered in Step 1 (e.g., stout/neckless builds, wheelchairs, eye patches, armor, animal companions, exact costume colors and motifs) instead of pasting every character onto an identical generic body.

## 3. Pelican Consistency & Exact IK Contact
- Always render the protagonist through `V.drawPelican(ctx, opts)` and standalone bikes through `V.drawBikeOnly(ctx, opts)` from `src/pelican.js`.
- `pelican.js` uses exact 2-bone IK bone lengths (`legs: 98+98`, `wings: 88+88`) sized to always exceed the maximum saddle-to-pedal (`180 px`) and shoulder-to-handlebar (`158 px`) distances — never scale or offset bike anchors independently of the Pelican body.
- Match Pelican expressions (`confident`, `smug`, `shock`, `fierce`, `sad`, `dizzy`, `hype`, `serene`) and poses (`ride`, `pose`, `dance1`, `dance2`, `punch`, `reach`, `bell`, `bow`) to each scene's emotional beat.

## 4. Smooth Motion & Continuous Left→Right Journey
- Drive horizontal movement with `V.G.journey(t, u, meta.dur, stopX, opts)` — its quintic smootherstep curve eliminates sudden starts/stops and integrates wheel rotation directly from ground distance so tires never slip.
- Drive multi-stage actions (wheelies, jumps, camera zooms, skill bursts) with `V.G.track(u, [[t0, v0], [t1, v1], ...])`.
- Add velocity/wind follow-through (`Math.sin(V.T * 6.5 + phase)`) to hair, ribbons, cloaks, and tail feathers, plus subtle micro-phase offsets across dancing/fighting groups.
- **Alternate composition between adjacent scenes**: never leave the Pelican parked at the same `x` and facing direction in two consecutive scenes. Alternate left-side (`flip: 1`) vs. right-side (`flip: -1`), close-up vs. wide shot, or ground vs. rooftop/aerial chase.

## 5. Rich Layered Backdrops & Spectacle VFX
- Every scene backdrop needs at least **4 depth layers**: multi-stop dramatic sky (with sun/moon/clouds/stage lights), far landmarks (0.15x parallax), detailed midground architecture/flora/arena (0.4x parallax), and perspective textured foreground ground (1.0x parallax).
- Use `V.gfx(key, w, h, fn)` to cache heavy static overlays (like halftone grids or complex stone textures) once per Chromium worker so per-frame render time stays under ~800 ms.
- Give every signature ability/move multi-layered VFX: radial plasma/energy rings, directional trails, flying debris/petals/sparks, comic SFX or calligraphy titles, and beat-synced speed lines.

## 6. Per-Scene BGM & Sound Design
- Every scene transition must switch to a **distinct musical arrangement** (new key, rhythm, and lead instrument via `audio/audio_kit.py`).
- Contrast high-energy scenes with genuine **dramatic silence drops** (1–6 s) during tragic twists, time-freezes, or aftermath punchlines.
- Punctuate comedic/travel moments with `engine.bell(t)` synced precisely to the frame where the Pelican presses its golden bicycle bell.
