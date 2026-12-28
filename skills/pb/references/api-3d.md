# Blender interfaces

X forward, Z up. Colors are six hex digits. In studio.py use mesh(name,verts,faces,color,parent=None,outline=.014,smooth=True), loft(name,rings,color,parent=None,outline=.014,n=20), oval(name,pos,size,color,parent=None,outline=.012), bar(a,b,radius,color,parent=None,name='Tube'), path(points,color,radius,parent=None,closed=False), key(item,frame,*fields).

film.build(plan,meta) calls rider.build(coat), art.build(meta), then art.performance(t,u,meta) → distance,effort,glance and rider.pose(model,frame,t,distance,effort,glance). Use performer.build(position) and performer.pose(actor,frame,t,reach) for secondary actors. Use seconds globally for t and locally for u. Key at round(t*24).

For compact shots use `{"at":0,"preset":"track"}` in plan.json. Build expands track, portrait or rise to eye/to/target. Explicit vectors override presets. Optional scene fields `"beats":{"glance":[[0,0],[1,1],[2,0]]}` and `"rings":[{"at":1,"dur":1,"pos":[5,1,2]}]` drive the default art hooks. beats.effort uses the same local seconds/value pairs. Compose beats.track(u,keys), beats.performance(t,u,meta) and beats.rings(meta) with custom art and acting. Place rings in world coordinates.
