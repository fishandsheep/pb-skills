# Parallel production for both modes

The lead owns the selected production directory, `pb-spec.md`, `visual-spec.json`, `public/timeline.json`, shared rendering code and final sign-off. Keep an approved script intact. For a fresh 3D production, use only the new project's inputs.

## Before parallel edits

If research is needed, split read-only work on characters, settings and sound references while the lead plans the story. Resolve conflicting findings against the brief before assigning implementation.

The lead writes one `visual-spec.json` in the project root. Record concrete palette roles and colors, character proportions and wardrobe, bicycle geometry, materials, outlines, lighting, coordinate units and axes, lens or projection, travel direction and stable scene seeds keyed by ID. Include shared helper signatures and contact points. Use the timeline as the only clock. Lock scene boundaries, cuts, contact frames and music cues there. Give everyone the same paths and project root. Use [role extracts](project.md) instead of sending the full files.

## Split the work

For a full build use up to three concurrent workers where supported. Handle small edits locally or delegate only the affected specialty. Prefer fresh contexts without inherited history. Send paths and role-specific details only. Characters need appearance and gesture data, sets need locations and effects, sound needs timed cues. Keep successful handoffs under 150 tokens unless more detail is needed for correctness. Reuse research agents where available. Send each agent only the relevant mode excerpts, its exclusive file list, expected interfaces and checks. Ask it to report changes and discrepancies to the lead, without spawning further agents or running production. With fewer slots, combine tasks or have the lead handle the remaining work. With no delegation, follow the same order locally.

| Owner | 2D files | Blender files |
|---|---|---|
| Characters and gestures | `src/theme.js`, `src/pelican.js` | `rider.py`, `performer.py` |
| Sets, props and effects | `src/landscape.js` | `art.py` including calls to agreed actor functions |
| Sound and synchronization | `audio/*.py` | `audio/*.py` |
| Lead, working concurrently | `src/scenes/*.js`, shared rig, timeline generator | Cameras, staging, `studio.py`, integration in `film.py` |

Use one shared rider, rig and material library across all scenes. Keep character poses and sets reproducible from the locked inputs, independent of execution order. Direct requests for shared changes to the lead. If a shared decision changes, update it once and notify affected owners before they continue.

## Integrate and review

Wait for all writers. Check helper signatures, silhouettes, hand and foot contacts, travel direction, color and sound timing across cuts. Freeze sources during every render. Only the lead launches the mode's production command. Render worker counts are independent of agent counts.

Reuse the same agents for parallel read-only review of motion, scene continuity and sound against the same encoded output. Report issues by frame or timestamp. The lead checks the film in context, coordinates fixes after rendering stops, repeats the affected checks and reports any unverified aspects.
