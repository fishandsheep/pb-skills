# Audio interfaces

In audio/build_audio.py import compose from score. Pass the parsed public/timeline.json to compose(timeline) for a stereo AudioEngine. Cues are dawn, mystery, chase, lament, triumph and silent. quiet mutes the score. Use absolute seconds, adding scene t0 to local contacts.

Add engine.bell(t0,gain=.28,pan=0), kick(t0,gain=.36), sword_slash(t0,gain=.26,pan=0), crowd_roar(t0,dur,gain=.22), noise(t0,dur,gain=.15,pan=0,seed=1), tone(t0,dur,freq,gain=.2,pan=0,inst="piano") or chord(t0,dur,notes,gain=.16,inst="strings"). Finish with engine.export_wav("audio/mix.wav").

The bundled build_audio.py adds scene-local `"foley":[{"kind":"bell","at":1,"options":{"gain":0.2}}]` cues (bell, kick, slash). Place on frame boundaries. Add custom sounds before export.
