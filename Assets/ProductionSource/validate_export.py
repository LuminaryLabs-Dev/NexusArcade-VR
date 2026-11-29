import bpy, json, sys, pathlib, hashlib, math
from mathutils import Vector
R=pathlib.Path(__file__).resolve().parents[1]
path=pathlib.Path(sys.argv[sys.argv.index('--')+1]);name=path.stem
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=str(path));D=bpy.context.evaluated_depsgraph_get();obs=list(bpy.context.scene.objects);ms=[o for o in obs if o.type=='MESH'];points=[];tris=0;bad=[]
for o in ms:
 e=o.evaluated_get(D);m=e.to_mesh();m.calc_loop_triangles();tris+=len(m.loop_triangles)
 for v in m.vertices:
  p=o.matrix_world@v.co
  if not all(math.isfinite(x) for x in p):bad.append(o.name)
  points.append(tuple(p))
 e.to_mesh_clear()
bounds=[[min(p[i] for p in points),max(p[i] for p in points)] for i in range(3)];assert len(ms)>0 and not bad
roots=[o for o in obs if o.name.startswith('Cabinet_NXA-') and o.type=='EMPTY'];screens=[o.name for o in ms if o.name.startswith('LiveScreen')];assert len(screens)==(1 if name.startswith('cabinet') else 15),(name,len(screens));
if name.startswith('cabinet'):assert abs(bounds[2][1]-1.75)<.02 and abs(bounds[2][0])<.01 and tris<=(3000 if name.endswith('LOD2') else 12000 if name.endswith('LOD1') else 30000),(bounds,tris)
else: assert (not name.endswith('LOD1') or tris<=300000),tris; assert len(roots)==15,(len(roots),[r.name for r in roots]);assert len(set(o.name for o in roots))==15
out={'file':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size,'mesh_objects':len(ms),'triangles':tris,'bounds_m':bounds,'live_screen_count':len(screens),'cabinet_instances':len(roots),'finite_coordinates':not bad,'verdict':'PASS: native GLB reimport structural checks; runtime/device/material parity not established'}
(R/'Validation'/f'{name}-glb-reimport.json').write_text(json.dumps(out,indent=2));print(json.dumps(out,indent=2));
