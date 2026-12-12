---
name: pb-spec
description: >-
  Research a theme online and draft a complete, reviewable film prompt and
  storyboard specification (pb-spec.md) for a "Pelican Riding a Bicycle" (鹈鹕踩车)
  video for user approval before filming. Use when invoked as "pb-spec <topic>" or
  when the user wants to review a full prompt/script first.
---

# pb-spec — Full Film Prompt & Storyboard Draft

Produce a thorough, readable, directly editable `./pb-spec.md` so the user can review and approve every detail before any rendering begins.

## Steps

1. **Research the Topic Online**: Search authoritative sources for `<topic>` to verify canonical chronology, exact character appearances (hair, outfit colors, signature props/companions/weapons), iconic quotes/memes, and exact opponent/ally pairings.
2. **Select Theme Direction**: Read [`../pb/references/style-matrix.md`](../pb/references/style-matrix.md) and choose the matching visual style, color palette, Pelican wardrobe (`V.setPelicanTheme`), transition set, and per-scene BGM genres.
3. **Write `./pb-spec.md`**: Structure it cleanly in the user's language with:
   - **Overview**: Film title (CN + EN), target duration (100–120 s, 24 fps), visual style & color palette.
   - **Protagonist Lock**: Consistent white Pelican + vintage road bike + exact `V.setPelicanTheme` wardrobe/headwear/crest.
   - **Canonical Cast & Props Sheet**: Every appearing character/ability with verified visual details (hair, colors, accessories, distinguishing traits).
   - **Scene-by-Scene Storyboard (Intro + 8–12 Scenes)**: For each scene specify `id`, time range (`t0–t1`), iconic beat, Pelican action & expression, **alternating left/right stop side & facing**, signature VFX/SFX, transition into next scene, and dedicated BGM genre/instruments.
4. **Pause for Review**: Summarize the draft concisely, point to `./pb-spec.md`, and ask the user what to tweak or whether to proceed with `pb`. Apply any requested edits back to `./pb-spec.md` until approved.

**Done when**: `./pb-spec.md` is complete and presented for user review. Do not scaffold or render until the user approves or invokes `pb`.
