# Production data

In a generated project run `python3 pb.py build` to compile one fenced `pb-plan` JSON block in pb-spec.md. For prose-only or approved scripts keep them intact and extract the production fields once into plan.json, then run `python3 pb.py build plan.json`. For Blender create this file inside the new production using only allowed inputs. Rebuild after plan changes. Build replaces visual-spec.json and public/timeline.json.

```pb-plan
{"visual":{"palette":{"sky":"#286697"},"characters":{"crest":"gold"},"sets":{"road":"slate"}},"scenes":[
  {"id":"intro","dur":4,"title":"Relay","music":"dawn","action":"scan the pass","sfx":"bell","seed":17},
  {"id":"pass","dur":8,"location":"ridge","music":"chase","seed":31}
]}
```

This short schema example needs the full story, art details and timing for production. Use lowercase IDs starting with a letter, then letters, digits or underscores. Durations are seconds on the 24 fps grid. Defaults are 120 bpm, contiguous times, alternating 2D stop/flip starting left, and distinct adjacent audible cues. Set quiet true for silence. Keep shared visual rules at visual root and specialist fields under characters and sets. Extra scene fields pass through. Blender requires a top-level coat (six hex digits) and at least two shots per scene starting at zero, with five seconds minimum total. See [camera presets](api-3d.md).

Use `python3 pb.py role characters|sets|audio [scene_id]` (choose one role). Shared timing accompanies cast/action/contact/pose/rider, location/props/effects/background/camera/shots or music/quiet/sfx/contact respectively. Inspect other fields by name as needed.

Run `python3 pb.py check` before rendering for timeline and required file checks. Add the final MP4 path to check decoded frame count, formats, audio duration and generate review JSON. Redirect long runs to a unique log under out/ and use `python3 pb.py summary out/run.log` for selected lines. Check the original exit status and inspect targeted errors on failure. Review footage separately.
