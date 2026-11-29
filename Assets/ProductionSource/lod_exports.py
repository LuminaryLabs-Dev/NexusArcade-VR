import bpy,sys,pathlib,json,math,hashlib
from collections import defaultdict
R=pathlib.Path(__file__).resolve().parents[1]
mode=sys.argv[sys.argv.index('--')+1]; level=int(sys.argv[sys.argv.index('--')+2]); assert mode in ('cabinet','showroom') and level in (1,2)
source=R/('Assets/Cabinet/Assembly/Exports/cabinet.glb' if mode=='cabinet' else 'Assets/Showroom/Exports/showroom.glb')
assert source.exists()
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(source))
S=bpy.context.scene; allobjs=list(S.objects); meshes=[o for o in allobjs if o.type=='MESH']
def cabinet_member(o):
 p=o
 while p:
  if p.name.startswith('Cabinet_NXA-') or p.name.startswith('NexusArcadeCabinet'):return True
  p=p.parent
 return mode=='cabinet'
def assetid(o):
 p=o
 while p:
  if p.name.startswith('M') and p.name[1:4].isdigit():return int(p.name[1:4])
  p=p.parent
 return None
# Original GLB geometry remains immutable. Remove only distant decorative submeshes,
# then decimate curved/vent geometry in a copy, preserving UV-mapped screen and art.
remove=[]; done={}; reduced=0
for o in meshes:
 if not cabinet_member(o):continue
 n=assetid(o)
 if level==1 and n in (29,32,33,34,35):remove.append(o);continue
 if level==2 and n in (26,27,28,29,30,31,32,33,34,35):remove.append(o);continue
 if o.name.startswith(('LiveScreen','MarqueeArtwork','SideArtwork')):continue
 me=o.data;me.calc_loop_triangles();t=len(me.loop_triangles)
 if t<40:continue
 # protected large planar panel surfaces retain original source silhouettes; simplify high-cost edge bevels and curved details
 ratio=(.43 if n in (7,17,18,19,20,21,22,23,24,25,27) else .65) if level==1 else (.095 if n in (7,17,18,19,20,21,22,23,24,25) else .16)
 if t*ratio<12:ratio=min(1,12/t)
 k=(me.as_pointer(),round(ratio,4));
 if k not in done:
  temp=o.copy();temp.data=me.copy();S.collection.objects.link(temp);md=temp.modifiers.new('LOD simplification','DECIMATE');md.ratio=ratio;md.use_collapse_triangulate=True;D=bpy.context.evaluated_depsgraph_get();D.update();new=bpy.data.meshes.new_from_object(temp.evaluated_get(D),preserve_all_data_layers=True,depsgraph=D);new.name=me.name+f'_LOD{level}';bpy.data.objects.remove(temp,do_unlink=True);done[k]=new;reduced+=1
 override=[s.material for s in o.material_slots];o.data=done[k]
 for j,m in enumerate(override):
  if j<len(o.material_slots) and m:o.material_slots[j].link='OBJECT';o.material_slots[j].material=m
for o in remove:bpy.data.objects.remove(o,do_unlink=True)
D=bpy.context.evaluated_depsgraph_get();tri=0;cabtri=0;screen=[]
for o in S.objects:
 if o.type!='MESH':continue
 m=o.data;m.calc_loop_triangles();t=len(m.loop_triangles);tri+=t
 if cabinet_member(o):cabtri+=t
 if o.name.startswith('LiveScreen'):screen.append(o.name)
assert len(screen)==(1 if mode=='cabinet' else 15)
out=source.with_name(source.stem+f'-LOD{level}.glb');bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_animations=False)
rec={'source':source.name,'level':level,'mode':mode,'triangles':tri,'cabinet_triangles':cabtri,'screens':len(screen),'simplified_unique_meshes':reduced,'removed_mesh_instances':len(remove),'output':out.name,'bytes':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()}
(R/'Validation'/f'{mode}-LOD{level}.json').write_text(json.dumps(rec,indent=2));print('LOD_RESULT',json.dumps(rec),flush=True)
