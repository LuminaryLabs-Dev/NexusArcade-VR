"""M03 bench: preserve M02 seat dimensions and repair load-path continuity.
Run in Blender: blender -b --python author_bench.py -- --source M02-Environment.blend --out DIR
"""
import bpy,sys,pathlib,argparse,json,math,gzip
from mathutils import Vector as V
p=argparse.ArgumentParser();p.add_argument('--source',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);A=p.parse_args(sys.argv[sys.argv.index('--')+1:]);O=A.out;O.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(A.source))
# Only use the accepted bench, not the unrelated sign models.
prefix=('Timber seat slat','Grounded steel leg','Floor bearing skid','Transverse seat support')
for o in list(bpy.data.objects):
 if o.type!='MESH' or not o.name.startswith(prefix):bpy.data.objects.remove(o,do_unlink=True)
parts=list(bpy.context.scene.objects);assert len(parts)==13,len(parts)
steel=bpy.data.materials['M02_1'];nickel=bpy.data.materials['M02_2']
def cuboid(name,xyz,dims,mat,bevel=.004):
 bpy.ops.mesh.primitive_cube_add(size=1,location=xyz);o=bpy.context.object;o.name=name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat)
 b=o.modifiers.new('Manufactured edge radius','BEVEL');b.width=bevel;b.segments=3; b.limit_method='ANGLE';bpy.ops.object.modifier_apply(modifier=b.name);parts.append(o);return o
def bolt(name,xyz,axis,r=.013,length=.021):
 bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=r,depth=length,location=xyz);o=bpy.context.object;o.name=name;o.rotation_euler=V(axis).to_track_quat('Z','Y').to_euler();o.data.materials.append(nickel);parts.append(o);return o
# Longitudinal braces run through the actual front/rear leg line (not the unsupported centre).
for y in (-.178,.178):
 cuboid('Longitudinal tie rail', (0,y,.167),(1.28,.052,.065),steel)
 for x in (-.64,.64):
  # plate covers the brace-to-leg junction; bolt extends into the plate and steel leg.
  s=1 if y>0 else -1
  cuboid('Tie rail joint plate',(x,y+s*.036,.167),(.095,.014,.092),steel,.0025)
  for z in (.145,.190):bolt('Tie rail fastener',(x,y+s*.047,z),(0,s,0),.009,.020)
# Seat frame longitudinal rails: contact both cross supports, and provide broad slat support.
for y in (-.183,.183):cuboid('Seat frame longitudinal rail',(0,y,.427),(1.52,.048,.022),steel,.002)
# Skid mounting fasteners and discreet caps; do not protrude through floor or seat surface.
for x in (-.64,.64):
 for y in (-.224,.224):bolt('Ground mounting fastener',(x,y,.022),(0,0,1),.012,.018)
# Verify broad overlap/contact in the manufactured assembly using world AABBs, separately from render.
bpy.context.view_layer.update()
def bbox(o):
 p=[o.matrix_world@V(c) for c in o.bound_box];return [[min(v[k] for v in p) for k in range(3)],[max(v[k] for v in p) for k in range(3)]]
B=[bbox(o) for o in parts]
links=[]
for i,a in enumerate(B):
 for j,b in enumerate(B[:i]):
  overlap=[min(a[1][k],b[1][k])-max(a[0][k],b[0][k]) for k in range(3)]
  if min(overlap)>=-.0002 and sum(v>.002 for v in overlap)>=2:links.append([i,j,overlap])
seen={i for i,b in enumerate(B) if abs(b[0][2])<.0001};ground=list(seen)
while True:
 new=seen|{j for i,j,_ in links if i in seen}|{i for i,j,_ in links if j in seen}
 if new==seen:break
 seen=new
assert len(seen)==len(parts),[(i,parts[i].name,B[i]) for i in range(len(parts)) if i not in seen]
size=[max(b[1][k] for b in B)-min(b[0][k] for b in B) for k in range(3)];assert all(abs(a-b)<.001 for a,b in zip(size,[1.75,.533,.53])),size
assert all(abs(B[i][0][2])<.0001 for i in ground)
(O/'bench-connectivity.json').write_text(json.dumps({'method':'AABB face/volume contact within 0.2 mm; structural approximation, not engineering load certification','parts':[{'name':o.name,'bounds':b} for o,b in zip(parts,B)],'links':links,'ground_indices':ground,'connected_to_ground':len(seen),'size_m':size},indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(O/'M03-Bench.blend'))
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0];p=O/'bench.glb';bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',use_selection=True,export_animations=False)
with (O/'bench.glb.gz').open('wb') as f:
 with gzip.GzipFile(filename='',mode='wb',fileobj=f,mtime=0,compresslevel=9) as z:z.write(p.read_bytes())
print('BENCH_CONNECTED',len(parts),'size',size,'contacts',len(links),flush=True)
