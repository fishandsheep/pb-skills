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
| **pb-pre** | `pb-pre <topic>` | Research and present 15–20 candidate iconic scenes for you to pick first |
| **pb-spec** | `pb-spec <topic>` | Draft a complete, reviewable storyboard (`pb-spec.md`) before filming |
| **pb-ask** | `pb-ask <topic>` | Co-design the film over 3–4 short interactive Q&A rounds |

All planning skills output `pb-spec.md`, which `pb` consumes directly.

## Requirements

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

Work in a fresh empty directory per film — the scaffolding is copied into the current working directory. Output: `out/<slug>.mp4`.

Full documentation (Chinese): [README.md](README.md)

## License

MIT
