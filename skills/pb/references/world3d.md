# Blender production for pb 3d

Use this workflow end to end. The production renderer is Blender 4.5 Eevee. Python 3, FFmpeg and ffprobe are required. `produce.py` resolves `BLENDER`, then the portable Linux installation at `~/.local/opt/blender-4.5.9-linux-x64/blender`, then PATH. No browser, server, WebGL or C++ shim participates in this pipeline. If Eevee fails, diagnose the error and report the actual blocker. Never silently swap renderers or fabricate success logs.

## 1. Start clean

Parse “从零开始”, “重做” and “from scratch” as fresh production requests. Preserve all old files. In a fresh production ignore old scripts, specs, timelines, frame caches and renders. Treat the requested topic as the creative direction. Otherwise import only the story beats of an explicitly selected or approved plan. Discard fixed left/right staging and 2D implementation details. Without a topic or plan, develop an original bicycle adventure.

Resolve the active skill directory. Pick an unused production name. The scaffolder refuses existing directories.

```bash
python3 ~/.agents/skills/pb/assets/new3d.py ride-blender
cd ride-blender
```

The five-second arcade ride is a smoke test. Replace its set, timing, wardrobe, acting and shots before delivering a requested story. Keep the pipeline files separate from art changes.

## 2. Lock the visual direction

Write a new `pb-spec.md` inside the production. Include a palette with six named roles, silhouette and costume descriptions, the rider's scale next to the cast, lighting direction, location landmarks, and emotional beats. Design original figures and scenes. Use supplied character material where available. Preserve the user's requested tone when inventing a cast. Keep mature dramatic human roles human unless the story calls for animals.

For dramatic action manga, give foreground figures angular jaws, sculpted brows, a distinct hair silhouette, a broad shoulder line and tapered torsos. Stage opposing lines of action, asymmetric planted feet, counter-rotation at hips and shoulders, and strong negative space between hands and faces. Use warm highlights against violet shadows, ink silhouettes, hard three-band lighting and selective graphic accents. Reserve palette inversions, canted close-ups and short impact holds for decisive beats. Test that the action reads without captions. Avoid a procession of identical waving figures or toy-like mascot substitutions.

For another theme, specify its own silhouette, light, material, costume and shot rules. Show the defining angles in the motion preview. Check likeness to the approved original design, anatomy, hands and expressions.

## 3. Build the film

Compile [production data](project.md) with pb.py using the included timeline as a schema. See the [Blender API](api-3d.md) or [audio API](api-audio.md) for the assigned role. Run `python3 pb.py check` before preview. Target 100–120 s at 24 fps unless the user specifies otherwise. Use contiguous scene intervals and unique lowercase IDs. Give each scene at least two local frame-aligned shots. Use three to five for longer scenes. Use [camera presets, action tracks and rings](api-3d.md) where appropriate. Each expanded shot defines `at` in seconds, camera start `eye`, endpoint `to`, `target` relative to the rider and optional `roll` in radians. Establish geography, cut to an intention or contact, then show the consequence. Vary viewpoints and subject size. Keep screen direction coherent across cuts.

- `studio.py` provides mesh profiles, ink shells, toon shading, shadow-receiving paving and scene setup. X is forward, Z up. Add location-specific geometry at foreground, action and horizon distances. Use silhouettes and light to separate actors from architecture.
- `art.build(meta)` constructs each set once. Branch by scene ID. Build landmarks and interaction props at the correct distance along the route. `art.performance(t,u,meta)` returns cumulative distance, effort and glance. Keep distance continuous unless the story relocates the rider. Use global time for wheel phase and local time for beats.
- `rider.py` provides analytic limb IK, keyframed wheel and pedal rotation, a profiled beak and a six-bone skinned scarf. Change actual geometry for new costumes. Write gesture-specific hand targets and recovery keys for actions that leave the bars. Keep one hand on the bar while riding.
- `performer.py` provides an original humanoid base. In `art.build`, store actors per scene, for example `actor = performer.build((4.2, 1.2, 0))`. In `performance`, call `performer.pose(actor, round(t*24), t, reach)` with a smooth 0–1 envelope. Develop role-specific faces, garment meshes, poses, expressions and contacts. Give each action preparation, weight transfer, contact, recoil and delayed recovery.
- `film.py` bakes poses and camera keys into editable scene files. Sample from absolute time. Check intersections, knee direction, reach, planted feet and grip. A failed IK reach is a staging error to correct.

Assign different adjacent `music` cues from dawn, mystery, chase, lament, triumph or silent. Preview runs `audio/build_audio.py` when present or `audio/score.py` otherwise, concurrently with rendering. Pass `--keep-audio` to preview for a supplied full-length mix. Final rendering uses the reviewed WAV unchanged. For production, adapt `audio/score.py` or call `compose(timeline)` from `audio/build_audio.py`, add original motifs, ambience and Foley synchronized to contact frames, then export `audio/mix.wav`. Check silent boundaries and exact duration.

## 4. Prove the look before scaling up

Run `python3 gpu_check.py` in the generated project. If a sandbox hides NVIDIA devices or returns a device permission error, use the host's approval mechanism to request GPU access for the check and the specific preview/final commands. Run only the reviewed project scripts with that access. Never disable the sandbox globally, install drivers or change device permissions. If access is denied, report the blocker and ask before accepting an unverified backend.

The default `--gpu auto` checks NVIDIA when detected. If NVIDIA is expected, use `--gpu required` for both stages, including when the sandbox hides all hardware indicators. `--gpu off` skips NVIDIA checks and does not force CPU rendering. Keep the same device, driver and mode across preview, final, reuse and serial comparison. Check `report.json` for per-scene Blender graphics PIDs and sampled memory. A reused scene has no new worker. Keep libx264 encoding unchanged.


Choose a representative five seconds containing a face, an action and a cut. Replace 0 with that start time. If the user requests only a sample, stop after delivering it.

```bash
python3 produce.py preview --start 0
```

Follow [video review](video-review.md) on `ride.mp4`. Check the preview against the written direction, including foot slip, silhouettes and clothing clipping. Compare `report.json` repeat indices to the planned holds. Record any fixes and rerender affected material. The source fingerprint proves consistency only.

## 5. Render and verify

Use the exact inspected preview directory, with its unique suffix.

```bash
python3 produce.py final --review out/preview-EXAMPLE
```

Each run creates a fresh output directory. Keep the editable .blend files. Apply the same [video review](video-review.md) to the final MP4. Check the opening, ending, audio sync and suspicious intervals in context. Fix defects before delivery. Report the actual output path, decoded frame count, repeats, duration, dimensions, codecs and any unverified aspects. Never fill missing frames or claim review of footage you did not inspect.


### Parallelism and reuse

- Keep the visual inputs inside the project and outside `audio/` and `out/`. Read only the current scene's metadata, global art settings and shared assets. Never use music cues or another scene's mutable state for drawing. Reset custom caches, random generators and actor lists on each build. Keep simulation and baking inside a complete scene. Use serial rendering for history-dependent scenes.
- The default scheduler picks 1, 2, 4 or 6 processes from CPU availability, scene count and available host memory on Linux. Each process claims whole scenes, longest first. With verified NVIDIA, cap auto at two processes sharing the GPU, reducing to one if VRAM is tight. Reserve 15% or 1 GiB, whichever is larger, then budget at least 3 GiB per worker or four times the preview’s sampled per-process MiB. Samples are estimates, not peak guarantees. Explicit worker counts override these limits. Reduce concurrency with `--workers 1` on constrained hardware. Do not split a scene across workers.
- Parallel and reused batches compare decoded RGB pixels against a serial render at scene boundaries, midpoints and both sides of cuts. Add `--verify-all` for a complete serial pass on request or for uncertain temporal effects. Sampling cannot certify unsampled frames. A mismatch or worker failure isolates the batch and triggers a clean serial render. Check `report.json` for workers, checked indices, reuse and any fallback.
- After edits, inspect a fresh preview. Within the same project and renderer environment, pass `--reuse out/final-EXAMPLE` to final to copy validated, unchanged scenes from a successful final run. Camera and other scene metadata changes invalidate that scene. Changes to shared art, code, timing or Blender build invalidate all scenes. Only reuse when the input rules above hold. Keep logs under `out/` or outside the project so they do not change source fingerprints.
