# 2D interfaces

1920×1080, top left origin, +Y down. Register `V.scenes.id = {draw(t,u,meta){...}}` in src/scenes/id.js. Seconds t global, u local, meta.dur length. Shots can run outside the interval during transitions.

- kit.js provides V.with2d(ctx => {...}) for Canvas2D, V.native(fn) for p5, V.text(str,x,y,size,opts), V.mix(a,b,p), V.clamp(x,min=0,max=1), V.rng(seed) returning a zero-argument generator. Restart it per frame.
- landscape.js provides V.landscape(ctx,distancePixels,mood) for sunrise, alpine or dusk.
- rig.js provides V.G.track(u,[[seconds,value],...]) and V.G.journey(t,u,dur,stopX,{enterDur,exitDur,actSpeed}). Returns x, speed, phase, wheelRot, crank and pedalBob.
- pelican.js provides V.setPelicanTheme(theme) and V.drawPelican(ctx,{x,y,scale,flip,expr,pose,crank,wheelRot,effort,gaze,nod,wave}). Use ±1 for flip, radians for nod, 0–1 for wave and effort.

## Reusable scene

For a data-only scene put this field on the scene in the plan. No scene file is needed.

```json
"recipe":{"mood":"alpine","camera":"push","rider":{"expr":"hype"},
  "gestures":[{"kind":"wave","at":1.5,"dur":1}],
  "effects":[{"kind":"sparks","at":2,"dur":0.5}]}
```

Choose wide, push, pull or follow. Use wave, nod or brake gestures and ring or sparks effects (optional x, y, color). Times are local seconds. Pass journey overrides in recipe.journey. For project-specific staging add top-level scene field `"custom":true` alongside recipe and write src/scenes/id.js, e.g.

```js
V.defineScene('pass', {
  pose(rider, {u}) { rider.gaze = V.G.track(u, [[0,0],[1,1],[3,0]]) },
  front(ctx, {j}) { ctx.fillRect(j.x - 15, 950, 30, 4) }
})
```

Optional hooks run in order pose(rider,state), camera, background (replaces landscape), behind, built-in rider and effects, front. Canvas hooks take (ctx,state) with state = {t,u,meta,j}. Use init(meta) for static setup. Keep custom draw for p5 brush scenes.
