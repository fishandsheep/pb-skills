---
name: pb-pre
description: >-
  Research a theme online and present 15–20 numbered iconic scenes for a "Pelican
  Riding a Bicycle" (鹈鹕踩车 / 醍醐踩车) video so the user can pick specific scenes
  or all of them before filming. Use when invoked as "pb-pre <topic>" or when the
  user wants to pre-select scenes first.
---

# pb-pre — Iconic Scene Pre-Selection Pool

Help the user cherry-pick iconic scenes before rendering anything.

## Steps

1. **Research the Topic Online**: Search authoritative sources for `<topic>` (plot/matches/expansions, fan-favorite memes, iconic character designs, exact rivalries/duos).
2. **Present a 15–20 Scene Candidate Menu**: Group by mood/role and number every candidate clearly in a compact table:
   - Columns: `#` | `Scene Name` | `Mood (热血/搞笑/名梗/催泪/终局)` | `Key Characters & Signature Moment` | `How the Pelican Joins on Bike`
   - Keep each row punchy (one line). Include famous memes and emotional highs alongside iconic action moments.
3. **Ask the User to Pick**: Prompt them concisely:
   - Reply with numbers in desired order (e.g., `1, 3, 5, 8, 12, 16`), `全选`, or ask to swap/add scenes.
   - Optionally ask if they want to change visual style or Pelican wardrobe (show your recommended default from [`../pb/references/style-matrix.md`](../pb/references/style-matrix.md) in one line).
4. **Lock Selection into `./pb-spec.md`**: Once the user chooses, verify exact canonical visual traits for every selected character/ability and write `./pb-spec.md` (title, total duration 100–120 s, Pelican wardrobe, character visual sheet, ordered scene table with left/right alternating Pelican stop positions, transitions, and per-scene BGM genres). Tell the user `./pb-spec.md` is ready and they can run `pb` to start filming (or edit `pb-spec.md` first).

**Done when**: The user has picked scenes and `./pb-spec.md` is written and ready for `pb`. Do not start rendering frames during `pb-pre`.
