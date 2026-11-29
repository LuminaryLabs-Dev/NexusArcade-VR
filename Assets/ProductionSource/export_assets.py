import bpy, pathlib, json, hashlib, re
R=pathlib.Path(__file__).resolve().parents[1];S=bpy.context.scene
# Exact source roots only: names of placed clones are suffixed, while authored roots have no numeric duplicate suffix.
roots={int(o.name[1:4]):o for o in bpy.data.objects if o.type=='EMPTY' and re.match(r'^M\d{3}_',o.name) and not re.search(r'\.\d{3}$',o.name) and o.get('asset_id')==o.name[:4]}
assert set(roots)==set(range(1,63)),sorted(roots)
for c in bpy.data.collections:c.hide_viewport=False;c.hide_render=False
bpy.context.view_layer.update()
D=bpy.context.evaluated_depsgraph_get();records=[]
for i,r in sorted(roots.items()):
 name=r.name;family='Cabinet' if i<=35 else 'Architecture' if i<=42 else 'Lighting' if i<=46 else 'Furniture' if i<=49 else 'Entrance' if i<=52 else 'Signage' if i<=56 else 'Props'
 folder=R/'Assets'/family/'Models'/name;folder.mkdir(parents=True,exist_ok=True)
 selected=[r,*r.children_recursive];bpy.ops.object.select_all(action='DESELECT');
 for o in selected:o.hide_set(False);o.select_set(True)
 path=folder/(name+'.glb');bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_apply=True,export_animations=False)
 assert path.stat().st_size>100
 tris=0
 for o in selected:
  if o.type=='MESH':
   ev=o.evaluated_get(D);me=ev.to_mesh();me.calc_loop_triangles();tris+=len(me.loop_triangles);ev.to_mesh_clear()
 record={'id':f'M{i:03}','name':name,'family':family,'source':'Assets/Showroom/Passes/P03.blend','source_object':name,'export':str(path.relative_to(R)),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size,'triangles_source':tris,'qualification':'exported, individual target reimport and visual review pending'}
 (folder/'asset.json').write_text(json.dumps(record,indent=2));records.append(record)
(R/'Validation'/'asset-inventory.json').write_text(json.dumps(records,indent=2));print('ASSET_EXPORT_RESULT',len(records),sum(a['bytes'] for a in records),flush=True)
