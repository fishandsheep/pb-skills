# pb-skills — "Pelican Riding a Bicycle" AI Film Skills

A suite of AI agent skills that generate a complete 1080p procedural tribute short film: one consistent white pelican riding a vintage road bicycle left-to-right through the iconic moments of **any** theme — TV dramas, Wuxia, MMO expansions, action games, Dota 2 TI esports, anime, cinema.

| Spec | Value |
|---|---|
| Video | 1920×1080 @ 24 fps, 100–120 s, H.264 |
| Audio | AAC 48 kHz stereo — per-scene BGM arrangements + frame-synced SFX, all synthesized in pure Python |
| Assets | **Zero external assets** — everything is drawn/synthesized procedurally |

## Skills

| Skill | Invoke | Purpose |
|---|---|---|
| **pb** (main) | `pb <topic>` | Full pipeline: research → script → scaffold → scenes → score → render → encode MP4 |
| **pb 3d** | `pb 3d Alpine chase` | Blender Eevee, cel shading, multiple shots and a five-second preview. |
| **pb-pre** | `pb-pre <topic>` | Research and present 15–20 candidate iconic scenes for you to pick first |
| **pb-spec** | `pb-spec <topic>` | Draft a complete, reviewable storyboard (`pb-spec.md`) before filming |
| **pb-ask** | `pb-ask <topic>` | Co-design the film over 3–4 short interactive Q&A rounds |

All planning skills output `pb-spec.md`, which `pb` consumes directly.

## Requirements

[3D production](skills/pb/references/world3d.md) uses Blender 4.5, Python 3, FFmpeg and ffprobe. Set `BLENDER` to the executable if needed. Request a fresh start to build in a new directory without importing an old plan.

2D requirements follow below.

- Node.js ≥ 22 (built-in WebSocket/fetch drives Chromium CDP; zero npm deps)
- Chromium/Chrome (set `CHROME_PATH` if not auto-detected)
- Python 3 (stdlib only) · ffmpeg
- An AI coding agent that supports skills (OpenCode, Claude Code, …)

## Install

```bash
git clone https://github.com/fishandsheep/pb-skills.git
cd pb-skills
./install.sh                                  # symlinks into ~/.agents/skills/
./install.sh ~/.config/opencode/skills        # optional: OpenCode dir
```

## Usage

```
pb 金庸武侠              # fully automatic
pb-pre 甄嬛传 → pick → pb   # pre-select scenes
pb-spec "Dota 2 TI" → review → pb
pb-ask 火影忍者 → Q&A → pb
```

Work in a fresh empty directory per film — the scaffolding is copied into the current working directory. 2D output is `out/<slug>.mp4`. 3D output is `out/final-*/ride.mp4`.

In a prepared 2D project, `WORKERS=6 bash tools/produce.sh out/film.mp4` builds audio and frames concurrently. Use `VERIFY_ALL=1 bash tools/produce.sh out/film.mp4` to compare every frame against serial output. Each run creates a new directory under `frames/`. With unchanged sources, resume frame rendering with `node tools/render.mjs --dir frames/run.XXXXXXXX --resume` using the actual directory.

## Project tools

The skill loads the selected [2D](skills/pb/references/workflow-2d.md) or [Blender](skills/pb/references/world3d.md) workflow on demand. To keep context small, request one scene by ID, for example `python3 pb.py role sets intro`. In 2D, a scene with a `recipe` needs no JavaScript file. Add `custom: true` for drawing hooks or omit the recipe to keep an existing `draw(t, u, meta)` scene.

In a newly generated project, run `python3 pb.py build` to compile the `pb-plan` block in `pb-spec.md` into the timeline and visual settings. For prose-only scripts extract a separate `plan.json` and use `python3 pb.py build plan.json`. Rebuilding replaces both outputs. See [production data](skills/pb/references/project.md).

Use `python3 pb.py role audio` for sound tasks or substitute `characters` or `sets`. Run `python3 pb.py check` before rendering, `python3 pb.py check out/film.mp4` after encoding and `python3 pb.py summary out/render.log` for log highlights. Combine [2D scenes and custom drawing](skills/pb/references/api-2d.md), [3D shots and actions](skills/pb/references/api-3d.md) and [Foley](skills/pb/references/api-audio.md).

## Parallel production

Where supported, `pb` and `pb 3d` spawn up to three subagents by default for characters and motion, sets and sound. The lead locks `visual-spec.json` and the timeline, directs shots, integrates changes and reviews the film. A single agent can follow the same [workflow](skills/pb/references/team.md).

In a prepared 3D project, the preview builds audio automatically. Pass `--keep-audio` to use an existing mix. Inspect it and substitute the actual preview directory before rendering the final film.

```bash
python3 produce.py preview --start 0
python3 produce.py final --review out/preview-EXAMPLE
```

The renderer selects 1, 2, 4 or 6 processes based on CPU and scene counts plus available memory on Linux. Use `--workers 1` for serial rendering when GPU memory is limited. Final rendering compares sampled frames by default. Add `--verify-all` for a slower comparison of every frame against serial output. After edits, rebuild and review the preview. Add `--reuse out/final-EXAMPLE` to the final command to reuse validated scenes from a previous final render.

3D detects NVIDIA and checks each newly rendered scene for a Blender graphics process. Pass `--gpu required` to both stages to require verification. If sandbox isolation blocks access, the agent requests permission for the affected commands. With verified NVIDIA, automatic scheduling uses free VRAM and preview samples and caps concurrency at two. Explicit `--workers` overrides the budget. `--gpu off` skips verification without forcing CPU rendering. For 2D, SwiftShader remains the default. Opt in with `PB_WEBGL=hardware bash tools/produce.sh out/film.mp4` and use the same backend when resuming.

Full documentation (Chinese): [README.md](README.md)

## License

MIT
