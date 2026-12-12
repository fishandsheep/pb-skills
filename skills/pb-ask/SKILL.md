---
name: pb-ask
description: >-
  Co-design a "Pelican Riding a Bicycle" (鹈鹕踩车 / 醍醐踩车) tribute film through
  focused multi-turn Q&A before filming. Use when invoked as "pb-ask" or
  "pb-ask <topic>", or when the user wants an interactive interview to shape the
  video's style, scenes, tone, and music.
---

# pb-ask — Interactive Film Co-Design Interview

Shape an open-ended idea into a concrete, approved `./pb-spec.md` in 3–4 short, lively Q&A rounds.

## Rules
- Ask **at most 2 sharp questions per turn**, always offering 2–4 concrete options plus a recommended default so the user can reply effortlessly (e.g., `1A 2B` or free text).
- Run quick web searches silently between turns when needed so every suggestion reflects authentic lore/moments of the topic.
- Stop interviewing as soon as the key creative decisions are settled — never pad extra rounds.

## Interview Arc (3–4 Turns)

1. **Turn 1 — Scope & Tone**: Confirm the exact theme/arc/era (e.g., all of Jin Yong vs. Condor Trilogy; all TI tournaments vs. TI8–TI10) and dominant vibe (e.g., 爆笑玩梗为主 / 热血史诗 + 反转搞笑 / 悲壮催泪拉满).
2. **Turn 2 — Art Style & Pelican Persona**: Offer 3 tailored visual styles + matching Pelican outfits/headwear (drawing from [`../pb/references/style-matrix.md`](../pb/references/style-matrix.md)) and confirm how deeply the Pelican meddles in scenes (强势抢戏主角 vs. 淡定乱入吐槽).
3. **Turn 3 — Must-Have Scenes, Pacing & Music**: Propose a tailored 8–12 scene shortlist (100–120 s) + per-scene BGM direction; ask which scenes to keep, cut, swap, or emphasize, plus any favorite memes/quotes to include.
4. **Wrap-Up**: Synthesize all answers + verified character appearances into `./pb-spec.md` (same format as `pb-spec`, with alternating left/right Pelican positions, transitions, and per-scene BGM). Present a brief summary and tell the user to run `pb` whenever ready to film.

**Done when**: All creative choices are settled with the user and saved to `./pb-spec.md`. Do not start rendering during `pb-ask`.
