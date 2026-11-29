import bpy,json,pathlib,hashlib,math,struct
R=pathlib.Path(__file__).resolve().parents[1];inv=json.loads((R/'Validation/asset-inventory.json').read_text());results=[]
for r in inv:
 p=R/r['export'];assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
 try:
  b=p.read_bytes();magic,version,n=struct.unpack_from('<4sII',b);assert magic==b'glTF' and version==2 and n==len(b)
  size,kind=struct.unpack_from('<I4s',b,12);assert kind==b'JSON';j=json.loads(b[20:20+size]);assert all('uri' not in v or v['uri'].startswith('data:') for v in j.get('buffers',[])+j.get('images',[]))
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(p));obs=list(bpy.context.scene.objects);ms=[o for o in obs if o.type=='MESH'];assert ms and any(o.name==r['name'] for o in obs),r['name']
  triangles=0;coords=[]
  for o in ms:
   m=o.data;m.calc_loop_triangles();triangles+=len(m.loop_triangles);coords.extend(tuple(o.matrix_world@v.co) for v in m.vertices)
  assert triangles>0 and coords and all(math.isfinite(c) for v in coords for c in v)
  results.append({'id':r['id'],'status':'PASS','triangles':triangles,'mesh_objects':len(ms),'source_sha256':r['sha256']})
 except Exception as e:results.append({'id':r['id'],'status':'FAIL','error':str(e)})
(R/'Validation'/'individual-glb-reimports.json').write_text(json.dumps(results,indent=2));print('INDIVIDUAL_REIMPORT_RESULT',sum(x['status']=='PASS' for x in results),len(results),flush=True);assert all(x['status']=='PASS' for x in results)
